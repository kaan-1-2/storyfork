import { AppError } from '../middleware/errors.js';
import { withTransaction } from './database.js';

// The address of an uploaded cover, or null. The version changes with every upload, so a
// browser may keep the picture without ever showing an old one.
export function coverUrlColumn(stories) {
  return `(
    SELECT '/api/v1/stories/' || sc.story_id || '/cover?v=' || sc.version
    FROM story_covers sc
    WHERE sc.story_id = ${stories}.id
  )`;
}

function notFound() {
  throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
}

export function createStoryCoverRepository(pool) {
  // Changes a cover only while the story is there and belongs to this author.
  function asAuthor(storyId, userId, change) {
    return withTransaction(pool, async (client) => {
      const story = await client.query(
        `SELECT id FROM stories
         WHERE id = $1 AND author_id = $2 AND status <> 'deleted'
         FOR UPDATE`,
        [storyId, userId],
      );
      if (!story.rowCount) notFound();
      await change(client);
      await client.query('UPDATE stories SET updated_at = now() WHERE id = $1', [storyId]);
      const saved = await client.query(
        `SELECT s.id, ${coverUrlColumn('s')} AS "coverUrl" FROM stories s WHERE s.id = $1`,
        [storyId],
      );
      return saved.rows[0];
    });
  }

  return {
    save: (storyId, userId, { contentType, image }) =>
      asAuthor(storyId, userId, (client) =>
        client.query(
          `INSERT INTO story_covers (story_id, content_type, image)
           VALUES ($1, $2, $3)
           ON CONFLICT (story_id) DO UPDATE
           SET content_type = EXCLUDED.content_type,
               image = EXCLUDED.image,
               version = gen_random_uuid(),
               created_at = now()`,
          [storyId, contentType, image],
        ),
      ),

    remove: (storyId, userId) =>
      asAuthor(storyId, userId, (client) =>
        client.query('DELETE FROM story_covers WHERE story_id = $1', [storyId]),
      ),

    // Everybody sees the cover of a published story; a draft shows it to its author only.
    async find(storyId, userId) {
      const result = await pool.query(
        `SELECT sc.content_type AS "contentType", sc.image
         FROM story_covers sc
         JOIN stories s ON s.id = sc.story_id
         WHERE s.id = $1
           AND ((s.status = 'published' AND s.hidden_at IS NULL)
             OR (s.status <> 'deleted' AND s.author_id = $2))`,
        [storyId, userId],
      );
      return result.rows[0] ?? notFound();
    },
  };
}
