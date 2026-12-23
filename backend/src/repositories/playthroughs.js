import { availableOpening } from './community-availability.js';
import { createHash } from 'node:crypto';
import { AppError } from '../middleware/errors.js';
import { withTransaction } from './database.js';

function notFound() {
  throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
}

function conflict(code, message) {
  throw new AppError(409, code, message);
}

async function lockAvailableStory(client, storyId) {
  const result = await client.query(
    `
    SELECT id, start_chapter_id
    FROM stories
    WHERE id = $1
      AND status = 'published'
      AND hidden_at IS NULL
    FOR SHARE
    `,
    [storyId],
  );

  if (!result.rows[0]) notFound();

  return result.rows[0];
}

async function getOwnedRun(client, userId, playthroughId, lock = false) {
  const result = await client.query(
    `
    SELECT *
    FROM playthroughs
    WHERE id = $1 AND user_id = $2
    ${lock ? 'FOR UPDATE' : ''}
    `,
    [playthroughId, userId],
  );

  if (!result.rows[0]) notFound();

  return result.rows[0];
}

// The community opening that carries on from an ending, as long as readers may see it.
async function findContinuation(client, chapterId) {
  const result = await client.query(
    `
    SELECT cs.id AS "communityStoryId", cs.title
    FROM community_starters cs
    WHERE cs.source_chapter_id = $1
      AND ${availableOpening('cs')}
    ORDER BY cs.published_at ASC, cs.id ASC
    LIMIT 1
    `,
    [chapterId],
  );

  return result.rows[0] ?? null;
}

// A stored answer may name a community story that was hidden after it was saved.
async function replayResponse(client, { status, body }) {
  if (!body.data.continuation) return { status, body };

  const continuation = await findContinuation(client, body.data.currentChapter.id);

  return { status, body: { data: { ...body.data, continuation } } };
}

async function readPlaythrough(client, run) {
  const chapterResult = await client.query(
    `
    SELECT id, title, body, is_ending AS "isEnding"
    FROM chapters
    WHERE id = $1 AND story_id = $2
    `,
    [run.current_chapter_id, run.story_id],
  );

  const choicesResult = await client.query(
    `
    SELECT id, label, position
    FROM choices
    WHERE chapter_id = $1 AND story_id = $2
    ORDER BY position ASC
    `,
    [run.current_chapter_id, run.story_id],
  );

  const historyResult = await client.query(
    `
    SELECT
      pc.step,
      c.chapter_id AS "chapterId",
      pc.choice_id AS "choiceId",
      pc.selected_at AS "selectedAt"
    FROM playthrough_choices pc
    JOIN choices c ON c.id = pc.choice_id
    WHERE pc.playthrough_id = $1
    ORDER BY pc.step ASC
    `,
    [run.id],
  );

  const continuation =
    run.status === 'completed' ? await findContinuation(client, run.current_chapter_id) : null;

  return {
    id: run.id,
    storyId: run.story_id,
    step: run.step,
    status: run.status,
    currentChapter: chapterResult.rows[0],
    choices: run.status === 'completed' ? [] : choicesResult.rows,
    history: historyResult.rows,
    endingChapterId: run.ending_chapter_id,
    startedAt: run.started_at,
    completedAt: run.completed_at,
    continuation,
  };
}

async function claimRequest(client, userId, operation, clientRequestId, payload) {
  const requestHash = createHash('sha256').update(JSON.stringify(payload)).digest('hex');

  const inserted = await client.query(
    `
    INSERT INTO idempotency_requests (
      user_id,
      operation,
      client_request_id,
      request_hash
    )
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (user_id, operation, client_request_id)
    DO NOTHING
    RETURNING id
    `,
    [userId, operation, clientRequestId, requestHash],
  );

  if (inserted.rows[0]) {
    return {
      id: inserted.rows[0].id,
      replay: null,
    };
  }

  const existing = await client.query(
    `
    SELECT *
    FROM idempotency_requests
    WHERE user_id = $1
      AND operation = $2
      AND client_request_id = $3
    FOR UPDATE
    `,
    [userId, operation, clientRequestId],
  );

  const record = existing.rows[0];

  if (record.request_hash !== requestHash) {
    conflict('IDEMPOTENCY_CONFLICT', 'This request ID was already used with different data.');
  }

  if (record.response_status === null) {
    throw new AppError(500, 'INTERNAL_ERROR', 'The request could not be completed.');
  }

  return {
    id: record.id,
    replay: {
      status: record.response_status,
      body: record.response_body,
      resourceId: record.resource_id,
    },
  };
}

async function saveResponse(client, requestId, status, resourceId, data) {
  const body = { data };

  await client.query(
    `
    UPDATE idempotency_requests
    SET response_status = $2,
        response_body = $3::jsonb,
        resource_id = $4
    WHERE id = $1
    `,
    [requestId, status, JSON.stringify(body), resourceId],
  );

  return { status, body };
}

export function createPlaythroughRepository(pool) {
  async function start(userId, storyId, clientRequestId) {
    return withTransaction(pool, async (client) => {
      const story = await lockAvailableStory(client, storyId);

      const request = await claimRequest(client, userId, 'playthrough.start', clientRequestId, {
        storyId,
      });

      if (request.replay) {
        await getOwnedRun(client, userId, request.replay.resourceId);

        return replayResponse(client, request.replay);
      }

      const chapterResult = await client.query(
        `
        SELECT id, is_ending
        FROM chapters
        WHERE id = $1 AND story_id = $2
        `,
        [story.start_chapter_id, storyId],
      );

      const chapter = chapterResult.rows[0];

      if (!chapter) notFound();

      const result = await client.query(
        `
        INSERT INTO playthroughs (
          user_id,
          story_id,
          current_chapter_id,
          ending_chapter_id,
          status,
          completed_at
        )
        VALUES (
          $1::uuid,
          $2::uuid,
          $3::uuid,
          CASE
            WHEN $4::boolean THEN $3::uuid
            ELSE NULL::uuid
          END,
          CASE
            WHEN $4::boolean THEN 'completed'
            ELSE 'active'
          END,
          CASE
            WHEN $4::boolean THEN now()
            ELSE NULL
          END
        )
        RETURNING *
        `,
        [userId, storyId, chapter.id, chapter.is_ending],
      );

      const run = result.rows[0];
      const data = await readPlaythrough(client, run);

      return saveResponse(client, request.id, 201, run.id, data);
    });
  }

  async function get(userId, playthroughId) {
    return withTransaction(pool, async (client) => {
      const existing = await getOwnedRun(client, userId, playthroughId);

      await lockAvailableStory(client, existing.story_id);

      const run = await getOwnedRun(client, userId, playthroughId, true);

      return readPlaythrough(client, run);
    });
  }

  // Everything the fate map is drawn from: the graph, the reader's own choices, and how many
  // readers last took each path. What the reader may see of it is decided in the service.
  async function readMap(userId, playthroughId) {
    return withTransaction(pool, async (client) => {
      const run = await getOwnedRun(client, userId, playthroughId);
      const story = await lockAvailableStory(client, run.story_id);

      const chapters = await client.query(
        `
        SELECT id, title, is_ending AS "isEnding"
        FROM chapters
        WHERE story_id = $1
        ORDER BY id ASC
        `,
        [run.story_id],
      );

      const choices = await client.query(
        `
        SELECT id, chapter_id AS "from", target_chapter_id AS "to", label
        FROM choices
        WHERE story_id = $1
        ORDER BY chapter_id ASC, position ASC
        `,
        [run.story_id],
      );

      const taken = await client.query(
        `
        SELECT
          pc.choice_id AS "choiceId",
          pc.reached_chapter_id AS "reached",
          bool_or(p.id = $3) AS "inThisRun"
        FROM playthrough_choices pc
        JOIN playthroughs p ON p.id = pc.playthrough_id
        WHERE p.user_id = $1 AND p.story_id = $2
        GROUP BY pc.choice_id, pc.reached_chapter_id
        `,
        [userId, run.story_id, run.id],
      );

      const readers = await client.query(
        `
        SELECT latest.choice_id AS "choiceId", COUNT(*)::int AS readers
        FROM (
          SELECT DISTINCT ON (p.user_id, c.chapter_id) pc.choice_id
          FROM playthrough_choices pc
          JOIN playthroughs p ON p.id = pc.playthrough_id
          JOIN choices c ON c.id = pc.choice_id
          WHERE p.story_id = $1
          ORDER BY p.user_id, c.chapter_id, pc.selected_at DESC, pc.playthrough_id
        ) latest
        GROUP BY latest.choice_id
        `,
        [run.story_id],
      );

      return {
        startChapterId: story.start_chapter_id,
        currentChapterId: run.current_chapter_id,
        chapters: chapters.rows,
        choices: choices.rows,
        taken: taken.rows,
        readers: readers.rows,
      };
    });
  }

  async function choose(userId, playthroughId, { choiceId, expectedStep, clientRequestId }) {
    return withTransaction(pool, async (client) => {
      const existing = await getOwnedRun(client, userId, playthroughId);

      await lockAvailableStory(client, existing.story_id);

      const request = await claimRequest(client, userId, 'playthrough.choose', clientRequestId, {
        playthroughId,
        choiceId,
        expectedStep,
      });

      if (request.replay) {
        return replayResponse(client, request.replay);
      }

      const run = await getOwnedRun(client, userId, playthroughId, true);

      if (run.status === 'completed') {
        conflict('PLAYTHROUGH_COMPLETE', 'This playthrough is already complete.');
      }

      if (run.step !== expectedStep) {
        conflict('STALE_STEP', 'Your reading progress has changed. Reload and try again.');
      }

      const choiceResult = await client.query(
        `
        SELECT
          c.id,
          c.target_chapter_id,
          target.is_ending
        FROM choices c
        JOIN chapters target
          ON target.id = c.target_chapter_id
          AND target.story_id = c.story_id
        WHERE c.id = $1
          AND c.chapter_id = $2
          AND c.story_id = $3
        `,
        [choiceId, run.current_chapter_id, run.story_id],
      );

      const choice = choiceResult.rows[0];

      if (!choice) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'The selected choice is not available on this chapter.',
        );
      }

      const nextStep = run.step + 1;

      await client.query(
        `
        INSERT INTO playthrough_choices (
          playthrough_id,
          step,
          choice_id,
          reached_chapter_id
        )
        VALUES ($1, $2, $3, $4)
        `,
        [run.id, nextStep, choice.id, choice.target_chapter_id],
      );

      const updated = await client.query(
        `
        UPDATE playthroughs
        SET current_chapter_id = $2::uuid,
            step = $3::integer,
            status = CASE
              WHEN $4::boolean THEN 'completed'
              ELSE 'active'
            END,
            ending_chapter_id = CASE
              WHEN $4::boolean THEN $2::uuid
              ELSE NULL::uuid
            END,
            completed_at = CASE
              WHEN $4::boolean THEN now()
              ELSE NULL
            END,
            updated_at = now()
        WHERE id = $1::uuid
        RETURNING *
        `,
        [run.id, choice.target_chapter_id, nextStep, choice.is_ending],
      );

      const data = await readPlaythrough(client, updated.rows[0]);

      return saveResponse(client, request.id, 200, run.id, data);
    });
  }

  return { start, get, readMap, choose };
}
