import { withTransaction } from './database.js';
import { coverUrlColumn } from './story-covers.js';
import { AppError } from '../middleware/errors.js';
import { validateGraph } from '../services/graph-validation.js';

const columns = `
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

async function loadGraph(client, storyId, userId) {
  const result = await client.query(
    `SELECT ${columns}
     FROM stories
     WHERE id = $1 AND author_id = $2
     FOR UPDATE`,
    [storyId, userId],
  );

  const story = result.rows[0];

  if (!story || story.status === 'deleted') {
    notFound();
  }

  const chapters = await client.query(
    `SELECT
       id,
       title,
       body,
       is_ending AS "isEnding"
     FROM chapters
     WHERE story_id = $1
     ORDER BY id`,
    [storyId],
  );

  const choices = await client.query(
    `SELECT
       id,
       chapter_id AS "chapterId",
       target_chapter_id AS "targetChapterId",
       label,
       position
     FROM choices
     WHERE story_id = $1
     ORDER BY chapter_id, position, id`,
    [storyId],
  );

  return {
    story,
    chapters: chapters.rows,
    choices: choices.rows,
  };
}

export function createPublicationRepository(pool) {
  async function validate(storyId, userId) {
    return withTransaction(pool, async (client) => {
      const graph = await loadGraph(client, storyId, userId);

      return validateGraph(graph.story, graph.chapters, graph.choices);
    });
  }

  async function publish(storyId, userId) {
    return withTransaction(pool, async (client) => {
      const graph = await loadGraph(client, storyId, userId);

      if (graph.story.hiddenAt !== null) {
        notFound();
      }

      if (graph.story.status === 'published') {
        return graph.story;
      }

      const validation = validateGraph(graph.story, graph.chapters, graph.choices);

      if (!validation.valid) {
        throw new AppError(
          400,
          'STORY_NOT_PUBLISHABLE',
          'The story is not ready for publication.',
          validation.issues,
        );
      }

      const result = await client.query(
        `UPDATE stories
         SET status = 'published',
             published_at = now(),
             updated_at = now()
         WHERE id = $1
         RETURNING ${columns}`,
        [storyId],
      );

      return result.rows[0];
    });
  }

  return { validate, publish };
}
