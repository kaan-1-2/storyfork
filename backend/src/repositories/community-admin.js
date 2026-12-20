import { withTransaction } from './database.js';
import { AppError } from '../middleware/errors.js';

// Management views include drafts and hidden openings, but never logically deleted ones.
const managementColumns = `
  cs.id,
  cs.title,
  cs.description,
  cs.genre,
  cs.cover_key AS "coverKey",
  cs.status,
  cs.published_at AS "publishedAt",
  cs.hidden_at AS "hiddenAt",
  cs.moderation_reason AS "moderationReason",
  cs.created_at AS "createdAt",
  cs.updated_at AS "updatedAt",
  json_build_object(
    'id', u.id,
    'displayName', u.display_name
  ) AS author,
  (
    SELECT COUNT(*)::int
    FROM community_parts p
    WHERE p.starter_id = cs.id
      AND p.status = 'published'
      AND p.hidden_at IS NULL
  ) AS "partCount",
  EXISTS (
    SELECT 1
    FROM community_parts p
    WHERE p.starter_id = cs.id
  ) AS "hasContributions"
`;

const columns = {
  title: 'title',
  description: 'description',
  genre: 'genre',
  coverKey: 'cover_key',
  openingBody: 'opening_body',
};

function notFound() {
  throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
}

export function createCommunityAdminRepository(pool) {
  async function findManaged(client, id, { withBody = false } = {}) {
    const result = await client.query(
      `
      SELECT ${managementColumns}${withBody ? ', cs.opening_body AS "openingBody"' : ''}
      FROM community_starters cs
      JOIN users u ON u.id = cs.author_id
      WHERE cs.id = $1
        AND cs.status <> 'deleted'
      `,
      [id],
    );

    return result.rows[0] ?? null;
  }

  // Opening writes and the first contribution (SF-07) share this row lock.
  async function lockOpening(client, id) {
    const result = await client.query(
      `
      SELECT id, status, opening_body
      FROM community_starters
      WHERE id = $1
      FOR UPDATE
      `,
      [id],
    );

    return result.rows[0] ?? null;
  }

  async function hasAnyContribution(client, id) {
    // Hidden and deleted parts still lock the opening body.
    const result = await client.query(
      'SELECT EXISTS (SELECT 1 FROM community_parts WHERE starter_id = $1) AS "exists"',
      [id],
    );

    return result.rows[0].exists;
  }

  async function list({ status = null, page = 1, pageSize = 12 } = {}) {
    const params = [];
    const conditions = ["cs.status <> 'deleted'"];

    if (status) {
      params.push(status);
      conditions.push(`cs.status = $${params.length}`);
    }

    const where = conditions.join(' AND ');

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM community_starters cs WHERE ${where}`,
      params,
    );

    const total = countResult.rows[0].total;

    const result = await pool.query(
      `
      SELECT ${managementColumns}
      FROM community_starters cs
      JOIN users u ON u.id = cs.author_id
      WHERE ${where}
      ORDER BY cs.updated_at DESC, cs.id ASC
      LIMIT $${params.length + 1}
      OFFSET $${params.length + 2}
      `,
      [...params, pageSize, (page - 1) * pageSize],
    );

    return {
      data: result.rows,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  async function get(id) {
    const opening = await findManaged(pool, id, { withBody: true });

    if (!opening) notFound();

    return opening;
  }

  async function create(adminId, input) {
    const result = await pool.query(
      `
      INSERT INTO community_starters
        (author_id, title, description, genre, cover_key, opening_body)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
      `,
      [
        adminId,
        input.title,
        input.description,
        input.genre,
        input.coverKey ?? null,
        input.openingBody,
      ],
    );

    return get(result.rows[0].id);
  }

  async function update(id, input) {
    await withTransaction(pool, async (client) => {
      const opening = await lockOpening(client, id);

      if (!opening || opening.status === 'deleted') notFound();

      const changes = { ...input };
      const publish = changes.status === 'published';

      delete changes.status;

      // Resending the unchanged body (for example from a full editor form) is not an edit.
      if ('openingBody' in changes && changes.openingBody === opening.opening_body.trim()) {
        delete changes.openingBody;
      }

      if ('openingBody' in changes && (await hasAnyContribution(client, id))) {
        throw new AppError(
          409,
          'OPENING_LOCKED',
          'The opening text cannot change after the first contribution.',
        );
      }

      const values = [id];
      const assignments = [];

      for (const [key, value] of Object.entries(changes)) {
        values.push(value);
        assignments.push(`${columns[key]} = $${values.length}`);
      }

      if (publish && opening.status === 'draft') {
        assignments.push("status = 'published'", 'published_at = now()');
      }

      if (!assignments.length) return;

      await client.query(
        `
        UPDATE community_starters
        SET ${assignments.join(', ')}, updated_at = now()
        WHERE id = $1
        `,
        values,
      );
    });

    return get(id);
  }

  async function remove(id) {
    await withTransaction(pool, async (client) => {
      const opening = await lockOpening(client, id);

      if (!opening) notFound();

      // Repeating a delete is safe and keeps returning 204.
      if (opening.status === 'deleted') return;

      await client.query(
        `
        UPDATE community_starters
        SET status = 'deleted', updated_at = now()
        WHERE id = $1
        `,
        [id],
      );
    });
  }

  return {
    list,
    get,
    create,
    update,
    remove,
  };
}
