import { test } from 'node:test';
import assert from 'node:assert/strict';

import { bundledStories } from '../../database/seeds/stories.js';
import { MEMORIES, memoryFor } from '../../frontend/src/features/reader/memories.js';

// Every choice that some journey can have made before it arrives at a chapter.
function choicesBefore(story, chapterId) {
  const wanted = new Set([story.chapters.findIndex((chapter) => chapter.id === chapterId)]);
  const found = new Set();
  for (const target of wanted) {
    for (const choice of story.choices.filter((item) => item.target === target)) {
      found.add(choice.id);
      wanted.add(choice.source);
    }
  }
  return found;
}

test('every memory can really happen, in both languages', () => {
  for (const memory of MEMORIES) {
    const story = bundledStories.find((item) =>
      item.chapters.some((chapter) => chapter.id === memory.chapterId),
    );
    assert.ok(story, memory.en);
    const before = choicesBefore(story, memory.chapterId);
    for (const id of memory.choiceIds) assert.ok(before.has(id), `${id}: ${memory.en}`);
    assert.ok(memory.tr.length > 20 && memory.tr !== memory.en);
  }
});

test('a chapter remembers the latest choice that matters, and otherwise says nothing', () => {
  const [memory] = MEMORIES;
  assert.equal(memoryFor(memory.chapterId, [], 'en'), '');
  assert.equal(memoryFor(memory.chapterId, [memory.choiceIds[0]], 'en'), memory.en);
  assert.equal(memoryFor(memory.chapterId, [memory.choiceIds[0]], 'tr'), memory.tr);
  assert.equal(memoryFor('elsewhere', memory.choiceIds, 'en'), '');
});
