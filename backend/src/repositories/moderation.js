import { titleMatches } from './title-search.js';
import { withTransaction } from './database.js';
import { lockOpening, lockPart } from './community-availability.js';
import { AppError } from '../middleware/errors.js';

// Moderation acts only on published, non-deleted content. Author-deleted content is
// never listed or restored here, and parts are listed only while their opening is.
const sources = {
  story: {
    table: 'stories',
    from: 'stories x',
    scope: "x.status = 'published'",
    newestFirst: 'x.published_at DESC, x.id ASC',
  },
  'community-story': {
    table: 'community_starters',
    from: 'community_starters x',
    scope: "x.status = 'published'",
    newestFirst: 'x.published_at DESC, x.id ASC',
  },
  'community-part': {
    table: 'community_parts',
    from: 'community_parts x JOIN community_starters cs ON cs.id = x.starter_id',
    scope: "x.status = 'published' AND cs.status = 'published'",
    newestFirst: 'x.created_at DESC, x.id ASC',
    // Continuations often share short titles, so rows also name their opening.
    extraColumns: `, json_build_object('id', cs.id, 'title', cs.title) AS "communityStory"`,
  },
};

function notFound() {
  throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
}

export function createModerationRepository(pool) {
  async function list({ resourceType, hidden = null, q = '', page = 1, pageSize = 12 }) {
    const source = sources[resourceType];
    const params = [];
    const conditions = [source.scope];

    if (hidden !== null) {
      conditions.push(hidden ? 'x.hidden_at IS NOT NULL' : 'x.hidden_at IS NULL');
    }

    if (q) {
      params.push(q);
      conditions.push(titleMatches('x', `$${params.length}`, source.table !== 'community_parts'));
    }

    const where = conditions.join(' AND ');

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM ${source.from} WHERE ${where}`,
      params,
    );

    const total = countResult.rows[0].total;

    const result = await pool.query(
      `
      SELECT
        x.id,
        x.title,
        CASE WHEN x.hidden_at IS NULL THEN 'published' ELSE 'hidden' END AS status,
        x.hidden_at AS "hiddenAt",
        json_build_object(
          'id', u.id,
          'displayName', u.display_name
        ) AS author,
        x.moderation_reason AS reason
        ${source.extraColumns ?? ''}
      FROM ${source.from}
      JOIN users u ON u.id = x.author_id
      WHERE ${where}
      ORDER BY ${source.newestFirst}
      LIMIT $${params.length + 1}
      OFFSET $${params.length + 2}
      `,
      [...params, pageSize, (page - 1) * pageSize],
    );

    return {
      data: result.rows.map((row) => ({
        id: row.id,
        resourceType,
        title: row.title,
        status: row.status,
        hiddenAt: row.hiddenAt,
        author: row.author,
        reason: row.reason,
        ...(row.communityStory ? { communityStory: row.communityStory } : {}),
      })),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  // Lock the same root row as related content writes: the story row for branching
  // stories, and the opening first (then the part) for community content.
  async function lockTarget(client, resourceType, id) {
    if (resourceType === 'story') {
      const result = await client.query(
        'SELECT id, status, hidden_at FROM stories WHERE id = $1 FOR UPDATE',
        [id],
      );
      const story = result.rows[0];

      return story?.status === 'published' ? story : null;
    }

    if (resourceType === 'community-story') {
      const opening = await lockOpening(client, id);

      return opening?.status === 'published' ? opening : null;
    }

    const owner = await client.query('SELECT starter_id FROM community_parts WHERE id = $1', [id]);

    if (!owner.rows[0]) return null;

    const opening = await lockOpening(client, owner.rows[0].starter_id);
    const part = await lockPart(client, id);

    return opening?.status === 'published' && part?.status === 'published' ? part : null;
  }

  async function setHidden(resourceType, id, moderatorId, { hidden, reason }) {
    const { table } = sources[resourceType];

    const row = await withTransaction(pool, async (client) => {
      const target = await lockTarget(client, resourceType, id);

      if (!target) notFound();

      // Every hide or unhide records who acted (moderated_by) and when (updated_at), so the
      // last moderation action stays known after hidden_at is cleared.
      if (hidden) {
        // Hiding again updates the reason and moderator but keeps the first hidden time.
        const result = await client.query(
          `
          UPDATE ${table}
          SET hidden_at = COALESCE(hidden_at, now()),
              moderation_reason = $2,
              moderated_by = $3,
              updated_at = now()
          WHERE id = $1
          RETURNING hidden_at AS "hiddenAt", moderation_reason AS reason
          `,
          [id, reason, moderatorId],
        );

        return result.rows[0];
      }

      // Unhiding visible content changes nothing.
      if (target.hidden_at === null) return { hiddenAt: null, reason: null };

      // moderated_by keeps the admin who last acted, so the unhide is attributed too.
      const result = await client.query(
        `
        UPDATE ${table}
        SET hidden_at = NULL,
            moderation_reason = NULL,
            moderated_by = $2,
            updated_at = now()
        WHERE id = $1
        RETURNING hidden_at AS "hiddenAt", moderation_reason AS reason
        `,
        [id, moderatorId],
      );

      return result.rows[0];
    });

    return { id, resourceType, hiddenAt: row.hiddenAt, reason: row.reason };
  }

  return {
    list,
    setHidden,
  };
}
