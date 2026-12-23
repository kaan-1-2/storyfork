import test from 'node:test';
import assert from 'node:assert/strict';

import { chapters } from '../../database/seeds/content.js';
import { BELL_STORY_ID, challengeFor } from '../../frontend/src/features/reader/challenges.js';
import { translate } from '../../frontend/src/i18n/translate.js';
import {
  collectShard,
  decisionTime,
  MAX_CANDLES,
  newRunState,
  resolveChallenge,
} from '../../frontend/src/features/reader/run-state.js';

test('challenges change candles once per chapter and stay within bounds', () => {
  let state = resolveChallenge(newRunState(), 'a', 'won');
  assert.equal(state.candles, MAX_CANDLES);
  state = resolveChallenge(state, 'b', 'lost');
  assert.equal(state.candles, MAX_CANDLES - 1);
  assert.equal(resolveChallenge(state, 'b', 'lost'), state);
  assert.equal(resolveChallenge(state, 'c', 'skipped').candles, MAX_CANDLES - 1);
  for (const id of ['d', 'e', 'f', 'g']) state = resolveChallenge(state, id, 'lost');
  assert.equal(state.candles, 0);
  assert.ok(decisionTime(0) < decisionTime(MAX_CANDLES));
});

test('a shard is collected once', () => {
  const state = collectShard(newRunState(), 'a');
  assert.deepEqual(collectShard(state, 'a').shards, ['a']);
});

test('challenges belong to real chapters of the bundled story and are translated', () => {
  const found = chapters
    .map((chapter) => challengeFor(BELL_STORY_ID, chapter.title))
    .filter(Boolean);
  assert.equal(found.length, 23);
  for (const { prompt } of found) assert.notEqual(translate(prompt, undefined, 'tr'), prompt);
  assert.equal(challengeFor('another-story', chapters[0].title), null);
});
