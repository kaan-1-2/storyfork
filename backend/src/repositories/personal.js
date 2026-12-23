import { AppError } from '../middleware/errors.js';
import { availableOpening, availablePart } from './community-availability.js';
import { partColumns, toPart } from './community-parts.js';

const visibleStory = `s.status = 'published' AND s.hidden_at IS NULL`;

function notFound() {
  throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
}

function pageResult(rows, total, { page, pageSize }) {
  return {
    data: rows,
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  };
}

function offset({ page, pageSize }) {
  return String(BigInt(page - 1) * BigInt(pageSize));
}

const storySummary = `json_build_object(
  'id', s.id,
  'title', s.title,
  'description', s.description,
  'genre', s.genre,
  'coverKey', s.cover_key,
  'author', json_build_object('id', su.id, 'displayName', su.display_name),
  'publishedAt', s.published_at
)`;

const communitySummary = `json_build_object(
  'id', cs.id,
  'title', cs.title,
  'description', cs.description,
  'genre', cs.genre,
  'coverKey', cs.cover_key,
  'author', json_build_object('id', cu.id, 'displayName', cu.display_name),
  'publishedAt', cs.published_at,
  'partCount', (
    SELECT COUNT(*)::int FROM community_parts p
    WHERE p.starter_id = cs.id AND ${availablePart('p')}
  )
)`;

export function createPersonalRepository(pool) {
  async function addFavorite(userId, storyId) {
    const story = await pool.query(`SELECT 1 FROM stories s WHERE s.id = $1 AND ${visibleStory}`, [
      storyId,
    ]);

    if (!story.rowCount) notFound();

    await pool.query(
      'INSERT INTO favorites (user_id, story_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [userId, storyId],
    );

    return { storyId, favorited: true };
  }

  async function removeFavorite(userId, storyId) {
    await pool.query('DELETE FROM favorites WHERE user_id = $1 AND story_id = $2', [
      userId,
      storyId,
    ]);
  }

  async function listFavorites(userId, paging) {
    const where = `f.user_id = $1 AND ${visibleStory}`;
    const count = await pool.query(
      `SELECT COUNT(*)::int AS total FROM favorites f JOIN stories s ON s.id = f.story_id WHERE ${where}`,
      [userId],
    );
    const rows = await pool.query(
      `
      SELECT ${storySummary}::jsonb || jsonb_build_object('favoritedAt', f.created_at) AS row
      FROM favorites f
      JOIN stories s ON s.id = f.story_id
      JOIN users su ON su.id = s.author_id
      WHERE ${where}
      ORDER BY f.created_at DESC, s.id ASC
      LIMIT $2 OFFSET $3
      `,
      [userId, paging.pageSize, offset(paging)],
    );

    return pageResult(
      rows.rows.map((item) => item.row),
      count.rows[0].total,
      paging,
    );
  }

  async function setBookmark(userId, openingId, partId) {
    const opening = await pool.query(
      `SELECT 1 FROM community_starters cs WHERE cs.id = $1 AND ${availableOpening('cs')}`,
      [openingId],
    );

    if (!opening.rowCount) notFound();

    if (partId !== null) {
      const part = await pool.query(
        `SELECT 1 FROM community_parts p WHERE p.id = $1 AND p.starter_id = $2 AND ${availablePart('p')}`,
        [partId, openingId],
      );

      if (!part.rowCount)
        throw new AppError(400, 'INVALID_PART', 'This part cannot be bookmarked.');
    }

    const result = await pool.query(
      `
      INSERT INTO community_bookmarks (user_id, starter_id, part_id, updated_at)
      VALUES ($1, $2, $3, now())
      ON CONFLICT (user_id, starter_id)
      DO UPDATE SET part_id = EXCLUDED.part_id, updated_at = now()
      RETURNING starter_id AS "communityStoryId", part_id AS "partId", updated_at AS "updatedAt"
      `,
      [userId, openingId, partId],
    );

    return result.rows[0];
  }

  async function removeBookmark(userId, openingId) {
    await pool.query('DELETE FROM community_bookmarks WHERE user_id = $1 AND starter_id = $2', [
      userId,
      openingId,
    ]);
  }

  async function listBookmarks(userId, paging) {
    const where = `b.user_id = $1 AND ${availableOpening('cs')}`;
    const count = await pool.query(
      `SELECT COUNT(*)::int AS total FROM community_bookmarks b JOIN community_starters cs ON cs.id = b.starter_id WHERE ${where}`,
      [userId],
    );
    const rows = await pool.query(
      `
      SELECT
        ${communitySummary} AS story,
        b.part_id AS "partId",
        b.updated_at AS "updatedAt",
        (b.part_id IS NOT NULL AND NOT EXISTS (
          SELECT 1 FROM community_parts p
          WHERE p.id = b.part_id AND ${availablePart('p')}
        )) AS "partUnavailable"
      FROM community_bookmarks b
      JOIN community_starters cs ON cs.id = b.starter_id
      JOIN users cu ON cu.id = cs.author_id
      WHERE ${where}
      ORDER BY b.updated_at DESC, cs.id ASC
      LIMIT $2 OFFSET $3
      `,
      [userId, paging.pageSize, offset(paging)],
    );

    return pageResult(rows.rows, count.rows[0].total, paging);
  }

  async function listContributions(userId, paging) {
    const count = await pool.query(
      'SELECT COUNT(*)::int AS total FROM community_parts WHERE author_id = $1',
      [userId],
    );
    const rows = await pool.query(
      `
      SELECT
        ${partColumns},
        cs.title AS "storyTitle",
        (${availableOpening('cs')}) AS "openingAvailable"
      FROM community_parts p
      JOIN users u ON u.id = p.author_id
      JOIN community_starters cs ON cs.id = p.starter_id
      WHERE p.author_id = $1
      ORDER BY p.created_at DESC, p.id ASC
      LIMIT $2 OFFSET $3
      `,
      [userId, paging.pageSize, offset(paging)],
    );

    return pageResult(
      rows.rows.map((row) => ({
        part: toPart(row, userId, { openingAvailable: row.openingAvailable }),
        story: { id: row.communityStoryId, title: row.openingAvailable ? row.storyTitle : null },
        openingAvailable: row.openingAvailable,
      })),
      count.rows[0].total,
      paging,
    );
  }

  return {
    addFavorite,
    removeFavorite,
    listFavorites,
    setBookmark,
    removeBookmark,
    listBookmarks,
    listContributions,
  };
}
