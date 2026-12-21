import { createHash } from 'node:crypto';

import { withTransaction } from './database.js';
import {
  availableOpening,
  availablePart,
  partPublicStatus,
  lockOpening,
  lockPart,
} from './community-availability.js';
import { AppError } from '../middleware/errors.js';

const MAX_DEPTH = 20;
const CREATE_OPERATION = 'community.part.create';

function notFound() {
  throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
}

function rejected(code, message) {
  throw new AppError(400, code, message);
}

// Same idempotency protocol as the SF-05 playthrough routes: one row per
// (user, operation, clientRequestId), written in the same transaction as the part,
// so a failed attempt leaves nothing behind and an exact retry replays the success.
async function claimRequest(client, userId, operation, clientRequestId, payload) {
  const requestHash = createHash('sha256').update(JSON.stringify(payload)).digest('hex');

  const inserted = await client.query(
    `
    INSERT INTO idempotency_requests (user_id, operation, client_request_id, request_hash)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (user_id, operation, client_request_id) DO NOTHING
    RETURNING id
    `,
    [userId, operation, clientRequestId, requestHash],
  );

  if (inserted.rows[0]) {
    return { id: inserted.rows[0].id, replay: null };
  }

  const existing = await client.query(
    `
    SELECT *
    FROM idempotency_requests
    WHERE user_id = $1 AND operation = $2 AND client_request_id = $3
    FOR UPDATE
    `,
    [userId, operation, clientRequestId],
  );

  const record = existing.rows[0];

  if (record.request_hash !== requestHash) {
    throw new AppError(
      409,
      'IDEMPOTENCY_CONFLICT',
      'This request ID was already used with different data.',
    );
  }

  if (record.response_status === null) {
    throw new AppError(500, 'INTERNAL_ERROR', 'The request could not be completed.');
  }

  return {
    id: record.id,
    replay: {
      status: record.response_status,
      body: record.response_body,
      resourceId: record.resource_id,
    },
  };
}

async function saveResponse(client, requestId, status, resourceId, data) {
  const body = { data };

  await client.query(
    `
    UPDATE idempotency_requests
    SET response_status = $2, response_body = $3::jsonb, resource_id = $4
    WHERE id = $1
    `,
    [requestId, status, JSON.stringify(body), resourceId],
  );

  return { status, body };
}

// Columns for one community part, read through the alias `p` joined to its author `u`.
// hasChildren counts every child ever written, including hidden and deleted ones,
// because any child locks editing. availableChildCount counts readable children only.
// SF-09 can reuse these columns together with toPart for contribution lists.
export const partColumns = `
  p.id,
  p.starter_id AS "communityStoryId",
  p.parent_part_id AS "parentPartId",
  p.title,
  p.body,
  p.author_id AS "authorId",
  u.display_name AS "authorName",
  p.is_ending AS "isEnding",
  p.depth,
  ${partPublicStatus('p')} AS status,
  p.created_at AS "createdAt",
  p.updated_at AS "updatedAt",
  EXISTS (
    SELECT 1
    FROM community_parts c
    WHERE c.starter_id = p.starter_id
      AND c.parent_part_id = p.id
  ) AS "hasChildren",
  (
    SELECT COUNT(*)::int
    FROM community_parts c
    WHERE c.starter_id = p.starter_id
      AND c.parent_part_id = p.id
      AND ${availablePart('c')}
  ) AS "availableChildCount"
`;

// Builds the public Part for the current viewer (null when signed out). Hidden and
// deleted parts stay in the tree as placeholders, but their title and body are never
// sent. Permissions only guide the interface; the write routes check them again.
// Pass openingAvailable: false when the part's opening is hidden, deleted, or a draft:
// then every part is a placeholder too, so a personal list (SF-09) never shows the text
// of an unavailable story, while the part's ID, position, author, and status remain.
export function toPart(row, viewerId = null, { openingAvailable = true } = {}) {
  const readable = row.status === 'published' && openingAvailable;
  const isAuthor = viewerId !== null && viewerId === row.authorId;

  return {
    id: row.id,
    communityStoryId: row.communityStoryId,
    parentPartId: row.parentPartId,
    title: readable ? row.title : null,
    body: readable ? row.body : null,
    author: {
      id: row.authorId,
      displayName: row.authorName,
    },
    isEnding: row.isEnding,
    depth: row.depth,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    hasChildren: row.hasChildren,
    availableChildCount: row.availableChildCount,
    canEdit: isAuthor && readable && !row.hasChildren,
    // An author may still delete an own part that moderation has hidden.
    canDelete: isAuthor && row.status !== 'deleted' && openingAvailable,
    canContinue: viewerId !== null && readable && !row.isEnding && row.depth < 20,
  };
}

export function createCommunityPartRepository(pool) {
  async function openingIsAvailable(openingId) {
    const result = await pool.query(
      `
      SELECT 1
      FROM community_starters cs
      WHERE cs.id = $1
        AND ${availableOpening('cs')}
      `,
      [openingId],
    );

    return result.rows.length > 0;
  }

  async function partBelongsToOpening(partId, openingId) {
    const result = await pool.query(
      'SELECT 1 FROM community_parts WHERE id = $1 AND starter_id = $2',
      [partId, openingId],
    );

    return result.rows.length > 0;
  }

  // Direct children of the opening (parentPartId null) or of one of its parts, oldest
  // first. Returns null when the opening is unavailable or the parent is not its part.
  async function listChildren(openingId, parentPartId, { page = 1, pageSize = 12 } = {}) {
    if (!(await openingIsAvailable(openingId))) return null;

    if (parentPartId !== null && !(await partBelongsToOpening(parentPartId, openingId))) {
      return null;
    }

    const params = [openingId];
    let parentCondition = 'p.parent_part_id IS NULL';

    if (parentPartId !== null) {
      params.push(parentPartId);
      parentCondition = `p.parent_part_id = $${params.length}`;
    }

    const where = `p.starter_id = $1 AND ${parentCondition}`;

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM community_parts p WHERE ${where}`,
      params,
    );

    const total = countResult.rows[0].total;

    const result = await pool.query(
      `
      SELECT ${partColumns}
      FROM community_parts p
      JOIN users u ON u.id = p.author_id
      WHERE ${where}
      ORDER BY p.created_at ASC, p.id ASC
      LIMIT $${params.length + 1}
      OFFSET $${params.length + 2}
      `,
      [...params, pageSize, (page - 1) * pageSize],
    );

    return {
      rows: result.rows,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  // The chain from the opening's first part down to the requested part. Parts are at
  // most 20 levels deep, so the walk is bounded. Returns [] for an unknown part.
  async function listAncestry(partId) {
    const result = await pool.query(
      `
      WITH RECURSIVE chain AS (
        SELECT id, starter_id, parent_part_id, 1 AS steps
        FROM community_parts
        WHERE id = $1
        UNION ALL
        SELECT parent.id, parent.starter_id, parent.parent_part_id, chain.steps + 1
        FROM community_parts parent
        JOIN chain
          ON parent.id = chain.parent_part_id
         AND parent.starter_id = chain.starter_id
        WHERE chain.steps < 20
      )
      SELECT ${partColumns}
      FROM chain
      JOIN community_parts p ON p.id = chain.id
      JOIN users u ON u.id = p.author_id
      ORDER BY p.depth ASC
      `,
      [partId],
    );

    return result.rows;
  }

  async function readPart(client, partId) {
    const result = await client.query(
      `
      SELECT ${partColumns}
      FROM community_parts p
      JOIN users u ON u.id = p.author_id
      WHERE p.id = $1
      `,
      [partId],
    );

    return result.rows[0] ?? null;
  }

  // Writes one continuation. Lock order: the opening first, then the parent part, the
  // same order as opening edits, moderation, and part edits, so they never deadlock and
  // every rule below is checked against the latest committed state.
  async function create(userId, openingId, input) {
    return withTransaction(pool, async (client) => {
      const opening = await lockOpening(client, openingId);

      if (!opening || opening.status !== 'published' || opening.hidden_at !== null) notFound();

      const request = await claimRequest(client, userId, CREATE_OPERATION, input.clientRequestId, {
        communityStoryId: openingId,
        parentPartId: input.parentPartId,
        title: input.title,
        body: input.body,
        isEnding: input.isEnding,
      });

      if (request.replay) {
        // A retry never revives a part that has since been hidden or deleted.
        const existing = await readPart(client, request.replay.resourceId);

        if (!existing || existing.status !== 'published') notFound();

        return request.replay;
      }

      let depth = 1;

      if (input.parentPartId !== null) {
        const parent = await lockPart(client, input.parentPartId);

        if (!parent) notFound();

        // Do not reveal anything about a part that belongs to another story.
        if (parent.starter_id !== openingId) {
          rejected('INVALID_PARENT', 'The selected part does not belong to this story.');
        }

        if (parent.status !== 'published' || parent.hidden_at !== null) notFound();

        if (parent.is_ending) {
          rejected('ENDING_HAS_NO_CONTINUATIONS', 'An ending cannot be continued.');
        }

        depth = parent.depth + 1;

        if (depth > MAX_DEPTH) {
          rejected('MAX_DEPTH_REACHED', 'This path has reached its maximum length.');
        }
      }

      if (depth === MAX_DEPTH && !input.isEnding) {
        rejected('MAX_DEPTH_REACHED', 'A part at the last allowed level must be an ending.');
      }

      const inserted = await client.query(
        `
        INSERT INTO community_parts
          (starter_id, parent_part_id, author_id, title, body, depth, is_ending)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
        `,
        [openingId, input.parentPartId, userId, input.title, input.body, depth, input.isEnding],
      );

      const row = await readPart(client, inserted.rows[0].id);

      return saveResponse(client, request.id, 201, row.id, toPart(row, userId));
    });
  }

  // Locks the opening, then the part. Someone else's part looks missing (404), the same
  // answer the shared requireOwner check gives; admins moderate but never rewrite.
  async function lockOwnPart(client, partId, userId) {
    // A part never moves to another opening, so reading its opening first is safe.
    const owner = await client.query('SELECT starter_id FROM community_parts WHERE id = $1', [
      partId,
    ]);

    if (!owner.rows[0]) notFound();

    const opening = await lockOpening(client, owner.rows[0].starter_id);

    if (!opening || opening.status !== 'published' || opening.hidden_at !== null) notFound();

    const part = await lockPart(client, partId);

    if (!part || part.author_id !== userId) notFound();

    return part;
  }

  // Any child ever written locks editing, including hidden and deleted children.
  async function hasAnyChild(client, part) {
    const result = await client.query(
      `
      SELECT EXISTS (
        SELECT 1 FROM community_parts WHERE starter_id = $1 AND parent_part_id = $2
      ) AS "exists"
      `,
      [part.starter_id, part.id],
    );

    return result.rows[0].exists;
  }

  async function update(userId, partId, changes) {
    return withTransaction(pool, async (client) => {
      const part = await lockOwnPart(client, partId, userId);

      if (part.status !== 'published' || part.hidden_at !== null) notFound();

      if (await hasAnyChild(client, part)) {
        throw new AppError(
          409,
          'PART_LOCKED',
          'This part already has a continuation, so it can no longer change.',
        );
      }

      const isEnding = changes.isEnding ?? part.is_ending;

      if (part.depth === MAX_DEPTH && !isEnding) {
        rejected('MAX_DEPTH_REACHED', 'A part at the last allowed level must be an ending.');
      }

      const columns = { title: 'title', body: 'body', isEnding: 'is_ending' };
      const values = [partId];
      const assignments = [];

      for (const [field, value] of Object.entries(changes)) {
        values.push(value);
        assignments.push(`${columns[field]} = $${values.length}`);
      }

      await client.query(
        `
        UPDATE community_parts
        SET ${assignments.join(', ')}, updated_at = now()
        WHERE id = $1
        `,
        values,
      );

      return toPart(await readPart(client, partId), userId);
    });
  }

  // Logical deletion: the row stays so descendants keep their place, and the public
  // view shows a placeholder. Moderation fields stay as an audit trail.
  async function remove(userId, partId) {
    await withTransaction(pool, async (client) => {
      const part = await lockOwnPart(client, partId, userId);

      // Repeating an own delete is safe and keeps answering 204.
      if (part.status === 'deleted') return;

      await client.query(
        "UPDATE community_parts SET status = 'deleted', updated_at = now() WHERE id = $1",
        [partId],
      );
    });
  }

  return {
    listChildren,
    listAncestry,
    create,
    update,
    remove,
  };
}
