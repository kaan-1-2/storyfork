import { AppError } from '../middleware/errors.js';
import { coverUrlColumn } from './story-covers.js';

export function createReadingProgressRepository(pool) {
  async function listProgress(userId, { page, pageSize }) {
    const result = await pool.query(
      `
      WITH latest_runs AS (
        SELECT DISTINCT ON (p.story_id)
          p.id,
          p.story_id,
          p.status,
          p.step,
          p.updated_at
        FROM playthroughs p
        JOIN stories s ON s.id = p.story_id
        WHERE p.user_id = $1
          AND s.status = 'published'
          AND s.hidden_at IS NULL
        ORDER BY
          p.story_id,
          p.started_at DESC,
          p.id ASC
      ),
      page_rows AS (
        SELECT
          json_build_object(
            'id', s.id,
            'title', s.title,
            'description', s.description,
            'genre', s.genre,
            'coverKey', s.cover_key,
            'coverUrl', ${coverUrlColumn('s')},
            'author', json_build_object(
              'id', u.id,
              'displayName', u.display_name
            ),
            'publishedAt', s.published_at
          ) AS story,
          p.id AS "playthroughId",
          p.status,
          p.step,
          p.updated_at AS "updatedAt"
        FROM latest_runs p
        JOIN stories s ON s.id = p.story_id
        JOIN users u ON u.id = s.author_id
        ORDER BY p.updated_at DESC, p.id ASC
        LIMIT $2 OFFSET $3
      )
      SELECT
        (SELECT COUNT(*)::int FROM latest_runs) AS total,
        COALESCE(
          (
            SELECT json_agg(
              r ORDER BY r."updatedAt" DESC, r."playthroughId" ASC
            )
            FROM page_rows r
          ),
          '[]'::json
        ) AS data
      `,
      [userId, pageSize, String(BigInt(page - 1) * BigInt(pageSize))],
    );

    const { total, data } = result.rows[0];

    return {
      data,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  async function getStatistics(userId, storyId) {
    const result = await pool.query(
      `
      WITH owned_story AS (
        SELECT id, status
        FROM stories
        WHERE id = $1
          AND author_id = $2
          AND status <> 'deleted'
      ),
      runs AS (
        SELECT p.*
        FROM playthroughs p
        JOIN owned_story s ON s.id = p.story_id
        WHERE s.status = 'published'
      ),
      totals AS (
        SELECT
          COUNT(*)::int AS starts,
          (
            COUNT(*) FILTER (
              WHERE status = 'completed'
            )
          )::int AS completions
        FROM runs
      ),
      ending_counts AS (
        SELECT
          c.id AS "chapterId",
          c.title,
          COUNT(p.id)::int AS count
        FROM chapters c
        JOIN owned_story s ON s.id = c.story_id
        LEFT JOIN runs p
          ON p.ending_chapter_id = c.id
          AND p.status = 'completed'
        WHERE c.is_ending = true
        GROUP BY c.id, c.title
      )
      SELECT
        s.id AS "storyId",
        t.starts,
        t.completions,
        CASE
          WHEN t.starts = 0 THEN 0
          ELSE t.completions::float / t.starts
        END AS "completionRate",
        COALESCE(
          (
            SELECT json_agg(
              e ORDER BY e.title ASC, e."chapterId" ASC
            )
            FROM ending_counts e
          ),
          '[]'::json
        ) AS endings
      FROM owned_story s
      CROSS JOIN totals t
      `,
      [storyId, userId],
    );

    if (!result.rows[0]) {
      throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
    }

    return result.rows[0];
  }

  return { listProgress, getStatistics };
}
