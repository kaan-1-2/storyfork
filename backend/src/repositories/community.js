import { titleMatches } from './title-search.js';
import { availableOpening, availablePart } from './community-availability.js';

// An opening is publicly available only when it is published and not hidden by moderation.
const publicOpening = availableOpening('cs');

// partCount counts only available continuations; hidden or deleted parts are excluded.
const summaryColumns = `
  cs.id,
  cs.title,
  cs.description,
  cs.genre,
  cs.cover_key AS "coverKey",
  json_build_object(
    'id', u.id,
    'displayName', u.display_name
  ) AS author,
  cs.published_at AS "publishedAt",
  (
    SELECT COUNT(*)::int
    FROM community_parts p
    WHERE p.starter_id = cs.id
      AND ${availablePart('p')}
  ) AS "partCount"
`;

export function createCommunityRepository(pool) {
  async function listPublicOpenings({
    q = '',
    genre = null,
    sort = 'newest',
    page = 1,
    pageSize = 12,
  } = {}) {
    const conditions = [publicOpening];

    const params = [];

    if (q) {
      params.push(q);
      conditions.push(titleMatches('cs', `$${params.length}`));
    }

    if (genre) {
      params.push(genre);
      conditions.push(`cs.genre = $${params.length}`);
    }

    const where = conditions.join(' AND ');

    const orderBy =
      sort === 'title' ? 'cs.title ASC, cs.id ASC' : 'cs.published_at DESC, cs.id ASC';

    const countResult = await pool.query(
      `
      SELECT COUNT(*)::int AS total
      FROM community_starters cs
      WHERE ${where}
      `,
      params,
    );

    const total = countResult.rows[0].total;

    const result = await pool.query(
      `
      SELECT ${summaryColumns}
      FROM community_starters cs
      JOIN users u ON u.id = cs.author_id
      WHERE ${where}
      ORDER BY ${orderBy}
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

  async function getPublicOpening(id) {
    const result = await pool.query(
      `
      SELECT
        ${summaryColumns},
        cs.opening_body AS "openingBody",
        (
          SELECT json_build_object('id', s.id, 'title', s.title, 'endingTitle', ch.title)
          FROM chapters ch
          JOIN stories s ON s.id = ch.story_id
          WHERE ch.id = cs.source_chapter_id
            AND s.status = 'published'
            AND s.hidden_at IS NULL
        ) AS "sourceStory"
      FROM community_starters cs
      JOIN users u ON u.id = cs.author_id
      WHERE cs.id = $1
        AND ${publicOpening}
      `,
      [id],
    );

    return result.rows[0] ?? null;
  }

  return {
    listPublicOpenings,
    getPublicOpening,
  };
}
