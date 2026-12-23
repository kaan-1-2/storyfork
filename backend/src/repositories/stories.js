import { withTransaction } from './database.js';
import { coverUrlColumn } from './story-covers.js';
import { AppError } from '../middleware/errors.js';

const metadata = `
  id,
  title,
  description,
  genre,
  cover_key AS "coverKey",
  ${coverUrlColumn('stories')} AS "coverUrl",
  status,
  start_chapter_id AS "startChapterId",
  created_at AS "createdAt",
  updated_at AS "updatedAt",
  hidden_at AS "hiddenAt"
`;

function notFound() {
  throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
}

export function createStoryRepository(pool) {
  async function lockStory(client, id, userId) {
    const result = await client.query(
      `SELECT * FROM stories
       WHERE id = $1 AND author_id = $2
       FOR UPDATE`,
      [id, userId],
    );

    if (!result.rows[0]) notFound();

    return result.rows[0];
  }

  async function create(userId, input) {
    const result = await pool.query(
      `INSERT INTO stories
       (author_id, title, description, genre, cover_key)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${metadata}`,
      [userId, input.title, input.description, input.genre, input.coverKey ?? null],
    );

    return result.rows[0];
  }

  async function update(id, userId, input) {
    return withTransaction(pool, async (client) => {
      const story = await lockStory(client, id, userId);

      if (story.status === 'deleted') notFound();

      if ('startChapterId' in input) {
        if (story.status !== 'draft') {
          throw new AppError(
            409,
            'PUBLISHED_CONTENT_LOCKED',
            'Published story content cannot be changed.',
          );
        }

        if (input.startChapterId !== null) {
          const chapter = await client.query(
            `SELECT id FROM chapters
             WHERE id = $1 AND story_id = $2`,
            [input.startChapterId, id],
          );

          if (!chapter.rowCount) {
            throw new AppError(400, 'VALIDATION_ERROR', 'Invalid start chapter.');
          }
        }
      }

      const columns = {
        title: 'title',
        description: 'description',
        genre: 'genre',
        coverKey: 'cover_key',
        startChapterId: 'start_chapter_id',
      };

      const values = [id];
      const assignments = [];

      for (const [key, value] of Object.entries(input)) {
        values.push(value);
        assignments.push(`${columns[key]} = $${values.length}${key === 'title' ? '::text' : ''}`);
        // The Turkish title belongs to the bundled title only.
        if (key === 'title')
          assignments.push(
            `title_tr = CASE WHEN title = $${values.length}::text THEN title_tr END`,
          );
      }

      const result = await client.query(
        `UPDATE stories
         SET ${assignments.join(', ')}, updated_at = now()
         WHERE id = $1
         RETURNING ${metadata}`,
        values,
      );

      return result.rows[0];
    });
  }

  async function remove(id, userId) {
    return withTransaction(pool, async (client) => {
      const story = await lockStory(client, id, userId);

      if (story.status === 'deleted') return;

      await client.query(
        `UPDATE stories
         SET status = 'deleted', updated_at = now()
         WHERE id = $1`,
        [id],
      );
    });
  }

  async function getEditor(id, userId) {
    return withTransaction(pool, async (client) => {
      await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');

      const result = await client.query(
        `SELECT ${metadata}
         FROM stories
         WHERE id = $1
           AND author_id = $2
           AND status <> 'deleted'`,
        [id, userId],
      );

      if (!result.rows[0]) notFound();

      const chapters = await client.query(
        `SELECT
           id,
           story_id AS "storyId",
           title,
           body,
           is_ending AS "isEnding"
         FROM chapters
         WHERE story_id = $1
         ORDER BY created_at, id`,
        [id],
      );

      const choices = await client.query(
        `SELECT
           id,
           chapter_id AS "chapterId",
           label,
           target_chapter_id AS "targetChapterId",
           position
         FROM choices
         WHERE story_id = $1
         ORDER BY chapter_id, position, id`,
        [id],
      );

      return {
        story: result.rows[0],
        chapters: chapters.rows,
        choices: choices.rows,
      };
    });
  }

  return { create, update, remove, getEditor };
}
