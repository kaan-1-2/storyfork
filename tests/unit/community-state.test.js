import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bookmarkPosition,
  communityPath,
  continuationBlocked,
  createPartAttempt,
  definitiveRejection,
  draftChanged,
  draftErrors,
  normalizedDraft,
  partDraft,
  readCommunityFilters,
} from '../../frontend/src/features/community/community-state.js';

const values = {
  title: '  A second road  ',
  body: 'A full paragraph for the continuation, long enough to satisfy the shared writing limits. '.repeat(
    2,
  ),
  isEnding: false,
};

test('an uncertain creation keeps its original key, parent and payload despite later value objects', () => {
  let ids = 0;
  const first = createPartAttempt(values, 'parent-a', null, () => `request-${++ids}`);
  const retried = createPartAttempt(
    { ...values, title: 'Different text' },
    'parent-b',
    first,
    () => `request-${++ids}`,
  );
  assert.equal(retried, first);
  assert.equal(retried.parentPartId, 'parent-a');
  assert.equal(retried.title, 'A second road');
  assert.equal(ids, 1);
  assert.equal(values.title, '  A second road  ');
});

test('a rejected attempt can be corrected with a new key while transient and auth failures retain it', () => {
  const first = createPartAttempt(values, null, null, () => 'first');
  assert.equal(definitiveRejection({ status: 400 }), true);
  assert.equal(definitiveRejection({ status: 409 }), true);
  for (const status of [0, 401, 403, 500, 503])
    assert.equal(definitiveRejection({ status }), false);
  const corrected = createPartAttempt(
    { ...values, title: 'Corrected text' },
    null,
    null,
    () => 'second',
  );
  assert.notEqual(corrected.clientRequestId, first.clientRequestId);
  assert.equal(corrected.parentPartId, null);
});

test('writing validation trims boundaries, counts Unicode code points and rejects NUL text', () => {
  assert.deepEqual(draftErrors({ title: ' 🦊 ', body: '🦊'.repeat(80), isEnding: false }), {});
  assert.ok(draftErrors({ ...values, body: ' x '.trim().repeat(79) }).body);
  assert.ok(draftErrors({ ...values, body: 'x'.repeat(3001) }).body);
  assert.ok(draftErrors({ ...values, title: 'x'.repeat(121) }).title);
  assert.ok(draftErrors({ ...values, body: values.body + '\u0000' }).body);
  assert.equal(normalizedDraft(values).title, 'A second road');
});

test('the final level starts as an ending and saved edit fields retain their existing state', () => {
  assert.equal(partDraft(null, 20).isEnding, true);
  assert.equal(partDraft(null, 19).isEnding, false);
  const original = partDraft({ title: 'Existing', body: values.body, isEnding: true }, 2);
  assert.equal(original.isEnding, true);
  assert.equal(draftChanged({ ...original }, original), false);
  assert.equal(draftChanged({ ...original, body: original.body + 'Changed' }, original), true);
  assert.ok(continuationBlocked({ status: 'deleted', depth: 1, isEnding: false }));
  assert.ok(continuationBlocked({ status: 'published', depth: 20, isEnding: true }));
  assert.equal(continuationBlocked({ status: 'published', depth: 1, isEnding: false }), '');
});

test('discovery URL state rejects malformed page/genre values without retaining stale filters', () => {
  assert.deepEqual(
    readCommunityFilters(new URLSearchParams('page=1.5&genre=unknown&sort=unknown&q=%20door%20')),
    { page: 1, genre: '', sort: 'newest', q: 'door' },
  );
  assert.deepEqual(readCommunityFilters(new URLSearchParams('page=3&genre=mystery&sort=title')), {
    page: 3,
    genre: 'mystery',
    sort: 'title',
    q: '',
  });
});

test('bookmark handoff identifies exactly the displayed position and marks placeholders unavailable', () => {
  assert.deepEqual(bookmarkPosition('story'), {
    communityStoryId: 'story',
    partId: null,
    available: true,
    path: '/community/story',
  });
  assert.equal(bookmarkPosition('story', { id: 'part', status: 'hidden' }).available, false);
  assert.equal(
    bookmarkPosition('story', { id: 'part', status: 'published' }).path,
    '/community/story/parts/part',
  );
  assert.equal(communityPath('a/b', 'c?d'), '/community/a%2Fb/parts/c%3Fd');
});
