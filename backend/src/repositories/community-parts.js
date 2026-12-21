import { availableOpening, availablePart, partPublicStatus } from './community-availability.js';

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
// Pass openingAvailable: false when the part's opening is hidden or deleted.
export function toPart(row, viewerId = null, { openingAvailable = true } = {}) {
  const readable = row.status === 'published';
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
    canEdit: isAuthor && readable && openingAvailable && !row.hasChildren,
    // An author may still delete an own part that moderation has hidden.
    canDelete: isAuthor && row.status !== 'deleted' && openingAvailable,
    canContinue:
      viewerId !== null && readable && openingAvailable && !row.isEnding && row.depth < 20,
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

  return {
    listChildren,
    listAncestry,
  };
}
