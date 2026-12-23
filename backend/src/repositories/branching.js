import { titleMatches } from './title-search.js';
import { coverUrlColumn } from './story-covers.js';

const summaryColumns = `
  s.id,
  s.title,
  s.description,
  s.genre,
  s.cover_key AS "coverKey",
  ${coverUrlColumn('s')} AS "coverUrl",
  json_build_object(
    'id', u.id,
    'displayName', u.display_name
  ) AS author,
  s.published_at AS "publishedAt"
`;

export function createBranchingRepository(pool) {
  async function listStories({
    q = '',
    genre = null,
    sort = 'newest',
    page = 1,
    pageSize = 12,
  } = {}) {
    const conditions = ["s.status = 'published'", 's.hidden_at IS NULL'];

    const params = [];

    if (q) {
      params.push(q);
      conditions.push(titleMatches('s', `$${params.length}`));
    }

    if (genre) {
      params.push(genre);
      conditions.push(`s.genre = $${params.length}`);
    }

    const where = conditions.join(' AND ');

    const orderBy = sort === 'title' ? 's.title ASC, s.id ASC' : 's.published_at DESC, s.id ASC';

    const countResult = await pool.query(
      `
      SELECT COUNT(*)::int AS total
      FROM stories s
      WHERE ${where}
      `,
      params,
    );

    const total = countResult.rows[0].total;

    const result = await pool.query(
      `
      SELECT ${summaryColumns}
      FROM stories s
      JOIN users u ON u.id = s.author_id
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

  async function getPublicStory(id) {
    const result = await pool.query(
      `
      SELECT
        ${summaryColumns},
        s.status,
        (
          SELECT COUNT(*)::int
          FROM chapters c
          WHERE c.story_id = s.id
        ) AS "chapterCount",
        (
          SELECT COUNT(*)::int
          FROM chapters c
          WHERE c.story_id = s.id
            AND c.is_ending = true
        ) AS "endingCount"
      FROM stories s
      JOIN users u ON u.id = s.author_id
      WHERE s.id = $1
        AND s.status = 'published'
        AND s.hidden_at IS NULL
      `,
      [id],
    );

    return result.rows[0] ?? null;
  }

  async function listOwnStories(authorId, { status = null, page = 1, pageSize = 12 } = {}) {
    const params = [authorId];

    const conditions = ['s.author_id = $1', "s.status <> 'deleted'"];

    if (status) {
      params.push(status);
      conditions.push(`s.status = $${params.length}`);
    }

    const where = conditions.join(' AND ');

    const countResult = await pool.query(
      `
      SELECT COUNT(*)::int AS total
      FROM stories s
      WHERE ${where}
      `,
      params,
    );

    const total = countResult.rows[0].total;

    const result = await pool.query(
      `
      SELECT
        ${summaryColumns},
        s.status,
        s.hidden_at AS "hiddenAt",
        s.updated_at AS "updatedAt"
      FROM stories s
      JOIN users u ON u.id = s.author_id
      WHERE ${where}
      ORDER BY s.updated_at DESC, s.id ASC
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

  return {
    listStories,
    getPublicStory,
    listOwnStories,
  };
}
