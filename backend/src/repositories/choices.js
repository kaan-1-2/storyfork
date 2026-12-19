import { withTransaction } from './database.js';
import { AppError } from '../middleware/errors.js';

const columns = `
  id,
  chapter_id AS "chapterId",
  label,
  target_chapter_id AS "targetChapterId",
  position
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
}

async function lockChapter(client, chapterId, userId) {
  const result = await client.query('SELECT story_id FROM chapters WHERE id = $1', [chapterId]);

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

async function lockChoice(client, choiceId, userId) {
  const result = await client.query('SELECT story_id FROM choices WHERE id = $1', [choiceId]);

  if (!result.rowCount) notFound();

  const storyId = result.rows[0].story_id;

  await lockDraft(client, storyId, userId);

  const choice = await client.query(
    `SELECT * FROM choices
     WHERE id = $1 AND story_id = $2`,
    [choiceId, storyId],
  );

  if (!choice.rowCount) notFound();

  return choice.rows[0];
}

async function validateTarget(client, storyId, chapterId, targetId, excludedChoiceId = null) {
  if (chapterId === targetId) {
    invalid('A choice cannot target its own chapter.');
  }

  const target = await client.query(
    `SELECT id FROM chapters
     WHERE id = $1 AND story_id = $2`,
    [targetId, storyId],
  );

  if (!target.rowCount) {
    invalid('Target chapter must belong to the same story.');
  }

  const duplicate = await client.query(
    `SELECT id FROM choices
     WHERE chapter_id = $1
       AND target_chapter_id = $2
       AND ($3::uuid IS NULL OR id <> $3)`,
    [chapterId, targetId, excludedChoiceId],
  );

  if (duplicate.rowCount) {
    invalid('A choice to this chapter already exists.');
  }
}

async function touchStory(client, storyId) {
  await client.query('UPDATE stories SET updated_at = now() WHERE id = $1', [storyId]);
}

export function createChoiceRepository(pool) {
  async function create(chapterId, userId, input) {
    return withTransaction(pool, async (client) => {
      const chapter = await lockChapter(client, chapterId, userId);

      if (chapter.is_ending) {
        invalid('Ending chapters cannot contain choices.');
      }

      const result = await client.query(
        `SELECT COUNT(*)::int AS total
         FROM choices WHERE chapter_id = $1`,
        [chapterId],
      );

      const total = result.rows[0].total;

      if (total >= 3) {
        invalid('A chapter can contain at most three choices.');
      }

      if (input.position > total + 1) {
        invalid('Invalid choice position.');
      }

      await validateTarget(client, chapter.story_id, chapterId, input.targetChapterId);

      await client.query('SET CONSTRAINTS choices_position_unique DEFERRED');

      await client.query(
        `UPDATE choices
         SET position = position + 1
         WHERE chapter_id = $1 AND position >= $2`,
        [chapterId, input.position],
      );

      const created = await client.query(
        `INSERT INTO choices
         (story_id, chapter_id, label, target_chapter_id, position)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING ${columns}`,
        [chapter.story_id, chapterId, input.label, input.targetChapterId, input.position],
      );

      await touchStory(client, chapter.story_id);

      return created.rows[0];
    });
  }

  async function update(choiceId, userId, input) {
    return withTransaction(pool, async (client) => {
      const choice = await lockChoice(client, choiceId, userId);

      const label = input.label ?? choice.label;
      const targetId = input.targetChapterId ?? choice.target_chapter_id;

      const position = input.position ?? choice.position;

      await validateTarget(client, choice.story_id, choice.chapter_id, targetId, choiceId);

      const count = await client.query(
        `SELECT COUNT(*)::int AS total
         FROM choices WHERE chapter_id = $1`,
        [choice.chapter_id],
      );

      if (position > count.rows[0].total) {
        invalid('Invalid choice position.');
      }

      await client.query('SET CONSTRAINTS choices_position_unique DEFERRED');

      if (position < choice.position) {
        await client.query(
          `UPDATE choices
           SET position = position + 1
           WHERE chapter_id = $1
             AND position >= $2
             AND position < $3`,
          [choice.chapter_id, position, choice.position],
        );
      }

      if (position > choice.position) {
        await client.query(
          `UPDATE choices
           SET position = position - 1
           WHERE chapter_id = $1
             AND position > $2
             AND position <= $3`,
          [choice.chapter_id, choice.position, position],
        );
      }

      const updated = await client.query(
        `UPDATE choices
         SET label = $2,
             target_chapter_id = $3,
             position = $4
         WHERE id = $1
         RETURNING ${columns}`,
        [choiceId, label, targetId, position],
      );

      await touchStory(client, choice.story_id);

      return updated.rows[0];
    });
  }

  async function remove(choiceId, userId) {
    return withTransaction(pool, async (client) => {
      const choice = await lockChoice(client, choiceId, userId);

      await client.query('SET CONSTRAINTS choices_position_unique DEFERRED');

      await client.query('DELETE FROM choices WHERE id = $1', [choiceId]);

      await client.query(
        `UPDATE choices
         SET position = position - 1
         WHERE chapter_id = $1 AND position > $2`,
        [choice.chapter_id, choice.position],
      );

      await touchStory(client, choice.story_id);
    });
  }

  return { create, update, remove };
}
