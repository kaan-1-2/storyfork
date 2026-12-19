import { withTransaction } from './database.js';
import { AppError } from '../middleware/errors.js';

const columns = `
  id,
  story_id AS "storyId",
  title,
  body,
  is_ending AS "isEnding"
`;

function notFound() {
  throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
}

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

async function lockDraft(client, storyId, userId) {
  const result = await client.query(
    `SELECT id, status
     FROM stories
     WHERE id = $1 AND author_id = $2
     FOR UPDATE`,
    [storyId, userId],
  );

  const story = result.rows[0];

  if (!story || story.status === 'deleted') notFound();

  if (story.status !== 'draft') {
    throw new AppError(
      409,
      'PUBLISHED_CONTENT_LOCKED',
      'Published story content cannot be changed.',
    );
  }

  return story;
}

async function lockChapter(client, chapterId, userId) {
  const result = await client.query(`SELECT story_id FROM chapters WHERE id = $1`, [chapterId]);

  if (!result.rowCount) notFound();

  const storyId = result.rows[0].story_id;

  await lockDraft(client, storyId, userId);

  const chapter = await client.query(
    `SELECT * FROM chapters
     WHERE id = $1 AND story_id = $2`,
    [chapterId, storyId],
  );

  if (!chapter.rowCount) notFound();

  return chapter.rows[0];
}

async function touchStory(client, storyId) {
  await client.query(`UPDATE stories SET updated_at = now() WHERE id = $1`, [storyId]);
}

export function createChapterRepository(pool) {
  async function create(storyId, userId, input) {
    return withTransaction(pool, async (client) => {
      await lockDraft(client, storyId, userId);

      const count = await client.query(
        `SELECT COUNT(*)::int AS total
         FROM chapters WHERE story_id = $1`,
        [storyId],
      );

      if (count.rows[0].total >= 30) {
        invalid('A story can contain at most 30 chapters.');
      }

      const result = await client.query(
        `INSERT INTO chapters
         (story_id, title, body, is_ending)
         VALUES ($1, $2, $3, $4)
         RETURNING ${columns}`,
        [storyId, input.title, input.body, input.isEnding],
      );

      await touchStory(client, storyId);

      return result.rows[0];
    });
  }

  async function update(chapterId, userId, input) {
    return withTransaction(pool, async (client) => {
      const chapter = await lockChapter(client, chapterId, userId);

      if (input.isEnding === true) {
        const choices = await client.query(
          `SELECT id FROM choices
           WHERE chapter_id = $1 LIMIT 1`,
          [chapterId],
        );

        if (choices.rowCount) {
          invalid('Remove outgoing choices before making this chapter an ending.');
        }
      }

      const mapping = {
        title: 'title',
        body: 'body',
        isEnding: 'is_ending',
      };

      const values = [chapterId];
      const assignments = [];

      for (const [key, value] of Object.entries(input)) {
        values.push(value);
        assignments.push(`${mapping[key]} = $${values.length}`);
      }

      const result = await client.query(
        `UPDATE chapters
         SET ${assignments.join(', ')}, updated_at = now()
         WHERE id = $1
         RETURNING ${columns}`,
        values,
      );

      await touchStory(client, chapter.story_id);

      return result.rows[0];
    });
  }

  async function remove(chapterId, userId) {
    return withTransaction(pool, async (client) => {
      const chapter = await lockChapter(client, chapterId, userId);

      const storyId = chapter.story_id;

      await client.query(
        `UPDATE stories
         SET start_chapter_id = NULL
         WHERE id = $1 AND start_chapter_id = $2`,
        [storyId, chapterId],
      );

      await client.query(
        `DELETE FROM choices
         WHERE story_id = $1
           AND (
             chapter_id = $2
             OR target_chapter_id = $2
           )`,
        [storyId, chapterId],
      );

      await client.query('SET CONSTRAINTS choices_position_unique DEFERRED');

      await client.query(
        `WITH ranked AS (
           SELECT id,
             ROW_NUMBER() OVER (
               PARTITION BY chapter_id
               ORDER BY position, id
             ) AS new_position
           FROM choices
           WHERE story_id = $1
         )
         UPDATE choices c
         SET position = ranked.new_position::smallint
         FROM ranked
         WHERE c.id = ranked.id`,
        [storyId],
      );

      await client.query(
        `DELETE FROM chapters
         WHERE id = $1 AND story_id = $2`,
        [chapterId, storyId],
      );

      await touchStory(client, storyId);
    });
  }

  return { create, update, remove };
}
