import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildFateMap, MINIMUM_READERS } from '../../backend/src/services/fate-map.js';
import {
  layoutFateMap,
  mapSummary,
  unopenedDoors,
} from '../../frontend/src/features/reader/fate-map-layout.js';

// start -> left | right, left -> end, right -> end | secret
const chapters = ['start', 'left', 'right', 'end', 'secret', 'orphan'].map((id) => ({
  id,
  title: `Title of ${id}`,
  isEnding: ['end', 'secret'].includes(id),
}));
const choices = [
  ['to-left', 'start', 'left'],
  ['to-right', 'start', 'right'],
  ['left-end', 'left', 'end'],
  ['right-end', 'right', 'end'],
  ['right-secret', 'right', 'secret'],
].map(([id, from, to]) => ({ id, from, to, label: `Label of ${id}` }));

function build(overrides) {
  return buildFateMap({
    startChapterId: 'start',
    currentChapterId: 'start',
    chapters,
    choices,
    taken: [],
    readers: [],
    ...overrides,
  });
}
const byId = (list) => Object.fromEntries(list.map((entry) => [entry.id, entry]));

test('a new journey keeps the titles and forks that lie ahead secret', () => {
  const map = build();
  const nodes = byId(map.nodes);
  assert.equal(nodes.start.title, 'Title of start');
  for (const id of ['left', 'right', 'end', 'secret']) {
    assert.equal(nodes[id].title, null);
    assert.equal(nodes[id].visited, false);
  }
  assert.equal(nodes.orphan, undefined);
  assert.equal(nodes.end.depth, 2);
  const edges = byId(map.edges);
  assert.equal(edges['to-left'].label, 'Label of to-left');
  assert.equal(edges['right-secret'].label, null);
  assert.ok(!JSON.stringify(map).includes('Title of secret'));
});

test('earlier journeys are remembered apart from the current one', () => {
  const map = build({
    currentChapterId: 'left',
    taken: [
      { choiceId: 'to-left', reached: 'left', inThisRun: true },
      { choiceId: 'to-right', reached: 'right', inThisRun: false },
    ],
  });
  const nodes = byId(map.nodes);
  assert.deepEqual([nodes.left.visited, nodes.left.known], [true, true]);
  assert.deepEqual([nodes.right.visited, nodes.right.known], [false, true]);
  const edges = byId(map.edges);
  assert.deepEqual([edges['to-right'].taken, edges['to-right'].known], [false, true]);
});

test('shares stay hidden until enough readers have passed the same fork', () => {
  const few = build({ readers: [{ choiceId: 'to-left', readers: MINIMUM_READERS - 1 }] });
  assert.equal(byId(few.edges)['to-left'].share, null);

  const many = build({
    readers: [
      { choiceId: 'to-left', readers: 4 },
      { choiceId: 'to-right', readers: 2 },
      { choiceId: 'right-secret', readers: 50 },
    ],
  });
  const edges = byId(many.edges);
  assert.equal(edges['to-left'].share, 67);
  assert.equal(edges['to-right'].share, 33);
  assert.equal(edges['right-secret'].share, null);
});

test('the sky has a place for every chapter and lists only doors that were passed by', () => {
  const map = build({
    currentChapterId: 'right',
    taken: [{ choiceId: 'to-right', reached: 'right', inThisRun: true }],
  });
  const sky = layoutFateMap(map);
  assert.equal(sky.nodes.length, 5);
  assert.equal(sky.edges.length, choices.length);
  for (const { x, y } of sky.nodes) {
    assert.ok(x > 0 && x < sky.width && y > 0 && y < sky.height);
  }
  // The fork that the reader stands at right now is not a missed door yet.
  assert.deepEqual(
    unopenedDoors(map).map((door) => door.id),
    ['to-left'],
  );
  assert.deepEqual(mapSummary(map), { total: 5, found: 2, endings: 2, endingsFound: 0 });
});

test('a run keeps its own way when a release gives its choice another target', () => {
  const map = build({
    currentChapterId: 'orphan',
    taken: [{ choiceId: 'to-left', reached: 'orphan', inThisRun: true }],
  });
  const nodes = byId(map.nodes);
  assert.equal(byId(map.edges)['to-left'].to, 'orphan');
  assert.equal(nodes.orphan.visited, true);
  assert.equal(nodes.orphan.title, 'Title of orphan');
  assert.ok(!map.nodes.some((node) => node.title === 'Title of left'));

  // For a new run of the same reader the choice leads to the new chapter, still unseen.
  const next = build({
    taken: [{ choiceId: 'to-left', reached: 'orphan', inThisRun: false }],
  });
  assert.equal(byId(next.edges)['to-left'].to, 'left');
  assert.equal(byId(next.nodes).left.title, null);
});
