import test from 'node:test';
import assert from 'node:assert/strict';

import { bundledStories } from '../../database/seeds/stories.js';
import { covers, isGenre } from '../../backend/src/catalogue.js';
import { validateGraph } from '../../backend/src/services/graph-validation.js';
import { transitionFor } from '../../frontend/src/features/reader/transitions.js';
import { loadContent, translateContent } from '../../frontend/src/i18n/translate.js';

await loadContent('tr');

const MINIMUM_CHOICES = 15;

for (const { title, description, genre, coverKey, chapters, choices } of bundledStories) {
  test(`${title}: passes the same validation as a published story`, () => {
    const result = validateGraph(
      { id: 'story', startChapterId: chapters[0].id },
      chapters,
      choices.map((choice) => ({
        id: choice.id,
        chapterId: chapters[choice.source].id,
        targetChapterId: chapters[choice.target].id,
      })),
    );
    assert.deepEqual(result.issues, []);
    assert.ok(isGenre(genre));
    assert.ok(covers.some((cover) => cover.key === coverKey));
  });

  test(`${title}: every ending needs at least fifteen real choices`, () => {
    const distance = new Map([[0, 0]]);
    for (const [source, steps] of distance) {
      for (const choice of choices.filter((item) => item.source === source)) {
        if (!distance.has(choice.target)) distance.set(choice.target, steps + 1);
      }
    }
    chapters.forEach((chapter, index) => {
      if (chapter.isEnding) {
        assert.ok(distance.get(index) >= MINIMUM_CHOICES, `${chapter.title} is too close`);
      } else {
        const options = choices.filter((choice) => choice.source === index);
        assert.ok(options.length >= 2, `${chapter.title} does not offer a real choice`);
      }
    });
  });

  test(`${title}: every choice is carried into the next chapter`, () => {
    for (const choice of choices) {
      const [english, turkish] = ['en', 'tr'].map((language) => transitionFor(choice.id, language));
      if (!chapters[choice.target].isEnding)
        assert.ok(english, `${choice.label} has no transition`);
      assert.equal(Boolean(english), Boolean(turkish), choice.label);
    }
  });

  test(`${title}: is fully translated into Turkish`, () => {
    const texts = [
      title,
      description,
      ...chapters.flatMap((chapter) => [chapter.title, chapter.body]),
      ...choices.map((choice) => choice.label),
    ];
    assert.deepEqual(
      texts.filter((text) => translateContent(text, 'tr') === text),
      [],
    );
  });
}
