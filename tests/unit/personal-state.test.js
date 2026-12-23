import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  findSavedEntry,
  positionIsSaved,
  readLibraryLocation,
} from '../../frontend/src/features/personal/personal-state.js';

test('library tabs keep an independent page and sanitize invalid URL values', () => {
  const params = new URLSearchParams(
    'section=bookmarks&favoritesPage=3&bookmarksPage=2&progressPage=4',
  );
  assert.deepEqual(readLibraryLocation(params), {
    section: 'bookmarks',
    page: 2,
    pageKey: 'bookmarksPage',
  });
  params.set('section', 'favorites');
  assert.equal(readLibraryLocation(params).page, 3);
  params.set('favoritesPage', '-1');
  assert.equal(readLibraryLocation(params).page, 1);
  params.set('section', 'unknown');
  assert.equal(readLibraryLocation(params).section, 'favorites');
});

test('saved position distinguishes opening, another part and unavailable saved parts', () => {
  assert.equal(positionIsSaved(null, null), false);
  assert.equal(positionIsSaved({ partId: null, partUnavailable: false }, null), true);
  assert.equal(positionIsSaved({ partId: 'a', partUnavailable: false }, 'b'), false);
  assert.equal(positionIsSaved({ partId: 'a', partUnavailable: true }, 'a'), false);
  assert.equal(positionIsSaved({ partId: 'a', partUnavailable: false }, 'a'), true);
});

test('saved-state lookup pages the exact API until the selected resource and forwards cancellation', async () => {
  const signal = new AbortController().signal,
    calls = [];
  const client = {
    listLibrary: async (section, { page, pageSize }, options) => {
      calls.push({ section, page, pageSize, signal: options.signal });
      return {
        data:
          page === 2
            ? [{ story: { id: 'target' }, partId: 'part' }]
            : [{ story: { id: 'other' }, partId: null }],
        pagination: { totalPages: 3 },
      };
    },
  };
  const result = await findSavedEntry(client, 'bookmarks', 'target', signal);
  assert.equal(result.partId, 'part');
  assert.equal(calls.length, 2);
  assert.equal(calls[1].signal, signal);
  assert.deepEqual(
    calls.map((call) => call.page),
    [1, 2],
  );
});

test('saved-state lookup does not turn failures into an unsaved state or scan beyond the last page', async () => {
  let calls = 0;
  const client = {
    listLibrary: async () => {
      calls++;
      return { data: [], pagination: { totalPages: 0 } };
    },
  };
  assert.equal(await findSavedEntry(client, 'favorites', 'missing'), null);
  assert.equal(calls, 1);
  const failure = new Error('Service unavailable');
  await assert.rejects(
    findSavedEntry(
      {
        listLibrary: async () => {
          throw failure;
        },
      },
      'favorites',
      'missing',
    ),
    (error) => error === failure,
  );
});
