import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';

import {
  framingAt,
  PASSAGE_MS,
  shotFor,
  TRAVEL_MS,
  viewsAt,
} from '../../frontend/src/components/scenes/gl/motion.js';
import {
  filmingOf,
  pickScene,
  SCENE_META,
} from '../../frontend/src/components/scenes/scene-picker.js';
import { chapters as firstChapters } from '../../database/seeds/content.js';
import { drownedLight } from '../../database/seeds/stories/drowned-light.js';
import { fifteenthWaking } from '../../database/seeds/stories/fifteenth-waking.js';
import { nightTrain } from '../../database/seeds/stories/night-train.js';
import { threeFlashes } from '../../database/seeds/stories/three-flashes.js';
import { DOORS } from '../../frontend/src/features/home/doors.js';
import { THEMES, validTheme } from '../../frontend/src/theme/themes.js';

const folder = new URL('../../frontend/src/components/scenes/gl/scenes/', import.meta.url);

test('every scene has a shader and every shader has a label', () => {
  const files = readdirSync(folder).map((file) => file.replace('.js', ''));
  assert.deepEqual(files.sort(), Object.keys(SCENE_META).sort());
});

// Which chapters of a story each picture (a scene and its variant) stands in for.
function picturesOf(chapters) {
  const shown = new Map();
  for (const { title } of chapters) {
    const scene = pickScene({ title });
    const picture = `${scene} ${filmingOf(title, scene).variant}`;
    shown.set(picture, [...(shown.get(picture) ?? []), title]);
  }
  return shown;
}

test('no picture is worn out by repetition', () => {
  for (const [chapters, most, atLeast] of [
    [fifteenthWaking.chapters, 2, 28],
    [threeFlashes.chapters, 1, 34],
    [drownedLight.chapters, 3, 36],
    [nightTrain.chapters, 3, 32],
    [firstChapters, 3, 35],
  ]) {
    const shown = picturesOf(chapters);
    assert.ok(shown.size >= atLeast, `${shown.size} different pictures`);
    for (const [picture, titles] of shown)
      assert.ok(titles.length <= most, `${picture}: ${titles}`);
  }
});

test('the warning on the wall is written in the language of the story', () => {
  assert.equal(filmingOf('Fourteen Marks', 'marks', 'en').variant, 0);
  assert.equal(filmingOf('Fourteen Marks', 'marks', 'tr').variant, 2);
  assert.equal(filmingOf('The Fifteenth Mark', 'marks', 'tr').variant, 3);
  assert.deepEqual(filmingOf('A story by a member', 'forest', 'tr'), {
    variant: 0,
    steady: false,
  });
});

test('a steady camera keeps the middle of the picture in sight', () => {
  for (let index = 0; index < 200; index += 1) {
    for (const seconds of [0, 19, 38]) {
      const { frame } = framingAt(shotFor(`chapter-${index}`), seconds, 1.6, true);
      assert.ok(frame[2] >= 0.84);
      assert.ok(Math.abs(frame[0]) <= 0.13 && Math.abs(frame[1]) <= 0.08);
    }
  }
});

test('every door shows a cover that exists', () => {
  for (const { cover } of DOORS) {
    const file = new URL(`../../frontend/public/covers/${cover}.jpg`, import.meta.url);
    assert.ok(existsSync(file), cover);
  }
});

test('a chapter always gets the same framing, and never looks past the picture', () => {
  assert.deepEqual(framingAt(shotFor(''), 5, 1.6), { frame: [0, 0, 1], roll: 0 });
  assert.deepEqual(shotFor('chapter-a'), shotFor('chapter-a'));
  for (let index = 0; index < 200; index += 1) {
    const shot = shotFor(`chapter-${index}`);
    for (const aspect of [0.5, 1.6]) {
      for (const seconds of [0, 7, 19, 38, 200]) {
        const { frame, roll } = framingAt(shot, seconds, aspect);
        const [x, y, zoom] = frame;
        // The corners of the tilted frame, in the coordinates of the scene.
        for (const side of [-1, 1]) {
          const cornerX = (aspect / 2) * zoom;
          const cornerY = (side / 2) * zoom;
          const reachX = Math.abs(Math.cos(roll) * cornerX - Math.sin(roll) * cornerY);
          const reachY = Math.abs(Math.sin(roll) * cornerX + Math.cos(roll) * cornerY);
          assert.ok(Math.abs(x) + reachX <= aspect / 2 + 0.001);
          assert.ok(Math.abs(y) + reachY <= 0.501);
        }
      }
    }
  }
});

test('the camera leans toward the choice, passes into the next scene and comes to rest', () => {
  const leaning = { direction: 'right', since: 0, released: 0 };
  const start = viewsAt({ now: 0, leaning, hasLast: false });
  const lean = viewsAt({ now: TRAVEL_MS, leaning, hasLast: false });
  assert.equal(start.old[2], 1);
  assert.ok(lean.old[2] < 0.7 && lean.old[0] > 0);

  const passage = { leaning, arrivedAt: 1000, passedFrom: 'right', hasLast: true };
  const arriving = viewsAt({ now: 1000, ...passage });
  assert.equal(arriving.mix, 0);
  assert.ok(Math.abs(arriving.old[2] - lean.old[2]) < 0.001, 'the old view does not jump');
  assert.equal(viewsAt({ now: 1000 + PASSAGE_MS, ...passage }), null);

  const released = { ...leaning, released: TRAVEL_MS };
  assert.equal(viewsAt({ now: TRAVEL_MS + 600, leaning: released, hasLast: false }), null);
});

test('an unknown saved theme falls back to the default', () => {
  assert.equal(validTheme('paper'), 'paper');
  assert.equal(validTheme('neon'), THEMES[0].key);
});
