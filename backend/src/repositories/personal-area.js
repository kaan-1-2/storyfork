import { AppError } from '../middleware/errors.js';
import { withTransaction } from './database.js';
import { coverUrlColumn } from './story-covers.js';
import {
  availableOpening,
  availablePart,
  lockOpening,
  lockPart,
} from './community-availability.js';
import { partColumns, toPart } from './community-parts.js';

const visibleStory = "s.status = 'published' AND s.hidden_at IS NULL";
const storySummary = `s.id, s.title, s.description, s.genre, s.cover_key AS "coverKey",
  ${coverUrlColumn('s')} AS "coverUrl",
  json_build_object('id',u.id,'displayName',u.display_name) AS author,
  s.published_at AS "publishedAt"`;

function missing() {
  throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
}

export function createPersonalAreaRepository(pool) {
  // A single statement gives page rows and totals the same availability snapshot.
  async function pageRows(sql, userId, { page, pageSize }, order) {
    const result = await pool.query(
      `WITH eligible AS (${sql}),
      page_rows AS (SELECT * FROM eligible ORDER BY ${order} LIMIT $2 OFFSET $3)
      SELECT (SELECT count(*)::int FROM eligible) AS total,
        COALESCE((SELECT json_agg(r ORDER BY ${order}) FROM page_rows r),'[]'::json) AS data`,
      [userId, pageSize, String(BigInt(page - 1) * BigInt(pageSize))],
    );
    const { total, data } = result.rows[0];
    return { data, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
  }

  async function saveFavorite(userId, storyId) {
    await withTransaction(pool, async (client) => {
      const result = await client.query(
        'SELECT status,hidden_at FROM stories WHERE id=$1 FOR UPDATE',
        [storyId],
      );
      const story = result.rows[0];
      if (!story || story.status !== 'published' || story.hidden_at !== null) missing();
      await client.query(
        'INSERT INTO favorites(user_id,story_id) VALUES($1,$2) ON CONFLICT DO NOTHING',
        [userId, storyId],
      );
    });
    return { storyId, favorited: true };
  }

  async function removeFavorite(userId, storyId) {
    await pool.query('DELETE FROM favorites WHERE user_id=$1 AND story_id=$2', [userId, storyId]);
  }

  async function saveBookmark(userId, openingId, partId) {
    return withTransaction(pool, async (client) => {
      const opening = await lockOpening(client, openingId);
      if (!opening || opening.status !== 'published' || opening.hidden_at !== null) missing();
      if (partId !== null) {
        const part = await lockPart(client, partId);
        if (!part || part.status !== 'published' || part.hidden_at !== null) missing();
        if (part.starter_id !== openingId) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'The selected part does not belong to this opening.',
          );
        }
      }
      const result = await client.query(
        `INSERT INTO community_bookmarks(user_id,starter_id,part_id)
        VALUES($1,$2,$3) ON CONFLICT(user_id,starter_id) DO UPDATE SET
          part_id=EXCLUDED.part_id,
          updated_at=CASE WHEN community_bookmarks.part_id IS DISTINCT FROM EXCLUDED.part_id
            THEN now() ELSE community_bookmarks.updated_at END
        RETURNING starter_id AS "communityStoryId",part_id AS "partId",updated_at AS "updatedAt"`,
        [userId, openingId, partId],
      );
      return result.rows[0];
    });
  }

  async function removeBookmark(userId, openingId) {
    await pool.query('DELETE FROM community_bookmarks WHERE user_id=$1 AND starter_id=$2', [
      userId,
      openingId,
    ]);
  }

  function listFavorites(userId, pagination) {
    return pageRows(
      `SELECT ${storySummary}, f.created_at AS "favoritedAt"
      FROM favorites f JOIN stories s ON s.id=f.story_id JOIN users u ON u.id=s.author_id
      WHERE f.user_id=$1 AND ${visibleStory}`,
      userId,
      pagination,
      '"favoritedAt" DESC,id ASC',
    );
  }

  function listBookmarks(userId, pagination) {
    return pageRows(
      `SELECT json_build_object('id',cs.id,'title',cs.title,'description',cs.description,
      'genre',cs.genre,'coverKey',cs.cover_key,'author',json_build_object('id',u.id,'displayName',u.display_name),
      'publishedAt',cs.published_at,'partCount',(SELECT count(*)::int FROM community_parts c
        WHERE c.starter_id=cs.id AND ${availablePart('c')})) AS story,
      b.starter_id AS "sortId",b.part_id AS "partId",b.updated_at AS "updatedAt",
      (b.part_id IS NOT NULL AND NOT (${availablePart('p')})) AS "partUnavailable"
      FROM community_bookmarks b JOIN community_starters cs ON cs.id=b.starter_id
      JOIN users u ON u.id=cs.author_id LEFT JOIN community_parts p ON p.id=b.part_id AND p.starter_id=cs.id
      WHERE b.user_id=$1 AND ${availableOpening('cs')}`,
      userId,
      pagination,
      '"updatedAt" DESC,"sortId" ASC',
    ).then((result) => ({
      ...result,
      data: result.data.map(({ sortId: _sortId, ...row }) => row),
    }));
  }

  async function listContributions(userId, pagination) {
    const result = await pageRows(
      `SELECT ${partColumns},
      (${availableOpening('cs')}) AS "openingAvailable",
      CASE WHEN ${availableOpening('cs')} THEN cs.title ELSE NULL END AS "storyTitle"
      FROM community_parts p JOIN users u ON u.id=p.author_id
      JOIN community_starters cs ON cs.id=p.starter_id WHERE p.author_id=$1`,
      userId,
      pagination,
      '"createdAt" DESC,id ASC',
    );
    return {
      ...result,
      data: result.data.map((row) => ({
        part: toPart(row, userId, { openingAvailable: row.openingAvailable }),
        story: { id: row.communityStoryId, title: row.storyTitle },
        openingAvailable: row.openingAvailable,
      })),
    };
  }

  return {
    saveFavorite,
    removeFavorite,
    saveBookmark,
    removeBookmark,
    listFavorites,
    listBookmarks,
    listContributions,
  };
}
