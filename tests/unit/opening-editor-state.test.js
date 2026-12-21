import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  changedFields,
  hasUnsavedWork,
  keepRejectedText,
  toForm,
} from '../../frontend/src/features/admin/opening-editor-state.js';

const savedOpening = {
  title: 'The Lighthouse Keeper',
  description: 'A lighthouse keeper hears a knock that should be impossible.',
  genre: 'mystery',
  coverKey: null,
  openingBody: 'The saved opening text that members have already continued from.',
};

const saved = toForm(savedOpening);

test('a refused opening text moves to its own copy and the box shows the saved text', () => {
  const values = { ...saved, title: 'The Lighthouse at Dawn', openingBody: 'My rewritten text' };

  const kept = keepRejectedText({ values, saved, rejectedBody: null });

  assert.equal(kept.rejectedBody, 'My rewritten text');
  assert.equal(kept.values.openingBody, saved.openingBody);
  assert.equal(kept.values.title, 'The Lighthouse at Dawn');
  assert.equal(hasUnsavedWork(kept.values, saved, kept.rejectedBody), true);
});

test('saving again after the lock never sends or erases the refused text', () => {
  const values = { ...saved, title: 'The Lighthouse at Dawn', openingBody: 'My rewritten text' };
  const kept = keepRejectedText({ values, saved, rejectedBody: null });

  // Regression: the second save sends only the other changed fields.
  assert.deepEqual(changedFields(kept.values, saved, true), { title: 'The Lighthouse at Dawn' });

  // The server copy replaces the form values, but the refused text lives apart from them.
  const afterSave = toForm({ ...savedOpening, title: 'The Lighthouse at Dawn' });

  assert.deepEqual(changedFields(afterSave, afterSave, true), {});
  assert.equal(kept.rejectedBody, 'My rewritten text');
  assert.equal(hasUnsavedWork(afterSave, afterSave, kept.rejectedBody), true);
});

test('only an explicit discard clears the refused text', () => {
  assert.equal(hasUnsavedWork(saved, saved, 'My rewritten text'), true);
  assert.equal(hasUnsavedWork(saved, saved, null), false);
});

test('an unchanged opening text is not treated as refused', () => {
  const values = { ...saved, title: 'Another title' };

  assert.deepEqual(keepRejectedText({ values, saved, rejectedBody: null }), {
    values,
    rejectedBody: null,
  });
});

test('a locked opening never sends its text, an unlocked one sends it trimmed', () => {
  const values = { ...saved, openingBody: `  ${saved.openingBody} with a new ending.  ` };

  assert.deepEqual(changedFields(values, saved, true), {});
  assert.deepEqual(changedFields(values, saved, false), {
    openingBody: `${saved.openingBody} with a new ending.`,
  });
});
