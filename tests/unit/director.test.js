import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  AIR_KINDS,
  LIGHTS,
  MOMENT_KINDS as DRAWN,
} from '../../frontend/src/components/scenes/gl/direct.js';
import {
  languageOf,
  lookFor,
  MOMENT_KINDS,
  momentFor,
  paceFor,
  tempoFor,
} from '../../frontend/src/features/reader/director.js';
import { bundledStories } from '../../database/seeds/stories.js';
import { loadContent, translateContent } from '../../frontend/src/i18n/translate.js';

await loadContent('tr');

test('everything the director asks for can be drawn', () => {
  assert.deepEqual([...MOMENT_KINDS].sort(), DRAWN.filter((kind) => kind !== 'none').sort());
  for (const story of bundledStories) {
    for (const node of story.chapters) {
      const look = lookFor(node);
      assert.ok(AIR_KINDS.includes(look.air), look.air);
      assert.ok(LIGHTS[look.light], look.light);
    }
  }
});

test('a sentence directs the same moment in both languages', () => {
  const pairs = [
    ['Somebody knocks on the red door.', 'Biri kırmızı kapıyı çalıyor.', 'knock'],
    ['The window opposite blinks.', 'Karşı pencere üç kere yanıyor.', 'flash'],
    ['You run.', 'Koşuyorsun.', 'run'],
    ['The bell tolls.', 'Çan çalıyor.', 'bell'],
    ['She whispers your name.', 'Adını fısıldıyor.', 'whisper'],
    ['The lamp goes out.', 'Lamba sönüyor.', 'dark'],
  ];
  for (const [english, turkish, kind] of pairs) {
    assert.equal(momentFor(english).kind, kind, english);
    assert.equal(momentFor(turkish).kind, kind, turkish);
  }
  assert.equal(momentFor('Bir çanta alıyorsun.').kind, null);
  assert.equal(momentFor(undefined).kind, null);
});

test('the same moment is not shown twice in a row', () => {
  assert.notEqual(momentFor('You run through the dark water.', 'run').kind, 'run');
});

test('the pulse races in danger, slows in silence and climbs with the journey', () => {
  const at = (text, tension = 0.5) => tempoFor(paceFor({ text, tension }));
  assert.ok(at('You run!') > at('You open the box.'));
  assert.ok(at('You open the box.') > at('Nobody speaks.'));
  assert.ok(at('You open the box.', 1) > at('You open the box.', 0));
  assert.equal(at('Nobody speaks.', 0), 0);
  assert.ok(at('You run!', 1) <= 146);
});

test('words that only look dangerous leave the picture alone', () => {
  const harmless = [
    'Burnunu senin gibi koluna siliyor.',
    'Alev yok. Fitil yok.',
    'Ön dişlerin yoktu.',
    'Motor donmuş.',
    'Sabah beşe kadar yeter.',
    'There is no flame.',
    'You had no front teeth.',
    'Water is still running out of the suitcases.',
    'It is written in a pencil that was running out.',
    'Your face burns.',
    'In daylight you would have thought about it three times.',
  ];
  for (const sentence of harmless) assert.equal(momentFor(sentence).kind, null, sentence);
});

test('the language of a chapter is recognised without asking the interface', () => {
  for (const { chapters } of bundledStories) {
    for (const { body } of chapters) {
      assert.equal(languageOf(body), 'en');
      assert.equal(languageOf(translateContent(body, 'tr')), 'tr');
    }
  }
});
