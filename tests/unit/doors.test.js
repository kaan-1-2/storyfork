import { test } from 'node:test';
import assert from 'node:assert/strict';

import { bundledStories } from '../../database/seeds/stories.js';
import { DOORS, savedEntryPath, storyEntryPath } from '../../frontend/src/features/home/doors.js';
import { loadContent, translate, translateContent } from '../../frontend/src/i18n/translate.js';

await loadContent('tr');

test('every door on the landing page opens the bundled story it names', () => {
  assert.deepEqual(
    DOORS.map(({ storyId, title }) => ({ id: storyId, title })),
    bundledStories.map(({ id, title }) => ({ id, title })),
  );
  for (const door of DOORS) {
    assert.equal(storyEntryPath(door.storyId), `/enter/${door.storyId}`);
    assert.notEqual(translateContent(door.title, 'tr'), door.title);
    for (const text of [door.teaser, door.line])
      assert.notEqual(translate(text, undefined, 'tr'), text);
  }
});

test('entering resumes an open journey and never restarts a finished one', () => {
  assert.equal(savedEntryPath('s', null), null);
  assert.equal(savedEntryPath('s', { status: 'active', playthroughId: 'p' }), '/read/p');
  assert.equal(savedEntryPath('s', { status: 'completed', playthroughId: 'p' }), '/stories/s');
});
