import { useState } from 'react';

import { Alert, Button, Card } from './ui.jsx';
import { useI18n } from '../i18n/i18n-context.js';
import { StoryScene } from './scenes/story-scene.jsx';
import { pickScene } from './scenes/scene-picker.js';

export function AuthorPreview({ graph, onClose }) {
  const { t, tc } = useI18n();
  const { story, chapters, choices } = graph;

  const [history, setHistory] = useState(story.startChapterId ? [story.startChapterId] : []);

  const currentChapterId = history.at(-1);

  const currentChapter = chapters.find((chapter) => chapter.id === currentChapterId);

  const currentChoices = choices
    .filter((choice) => choice.chapterId === currentChapterId)
    .sort((first, second) => first.position - second.position);

  function handleChoice(choice) {
    if (
      currentChapter?.isEnding ||
      choice.chapterId !== currentChapterId ||
      !chapters.some((chapter) => chapter.id === choice.targetChapterId)
    ) {
      return;
    }

    setHistory((previous) => [...previous, choice.targetChapterId]);
  }

  function handleBack() {
    setHistory((previous) => (previous.length > 1 ? previous.slice(0, -1) : previous));
  }

  function handleRestart() {
    setHistory(story.startChapterId ? [story.startChapterId] : []);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="rounded-full bg-lilac px-4 py-2 text-sm font-semibold text-plum">
          {t('Author preview')}
        </span>

        <Button variant="secondary" onClick={onClose}>
          {t('Close preview')}
        </Button>
      </div>

      <Alert variant="info" title={t('Preview mode')}>
        {t(
          'You are exploring the saved version of your story. Your progress will not be recorded or included in reader statistics.',
        )}
      </Alert>

      <Card>
        <header className="border-b border-line pb-6 text-center">
          <p className="text-sm font-medium uppercase tracking-wider text-plum">
            {t('Story preview')}
          </p>

          <h2 className="mt-3 break-words font-serif text-3xl text-ink sm:text-4xl">
            {tc(story.title)}
          </h2>
        </header>

        {!currentChapter ? (
          <div className="py-8">
            <Alert variant="warning" title={t('Preview unavailable')}>
              {story.startChapterId
                ? t('The starting chapter could not be found.')
                : t('Set a starting chapter in the story editor before previewing your story.')}
            </Alert>

            <div className="mt-6 flex justify-center">
              <Button onClick={onClose}>{t('Return to editor')}</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="pt-6">
              <StoryScene
                key={currentChapter.id}
                scene={pickScene({
                  title: tc(currentChapter.title),
                  body: tc(currentChapter.body),
                  isEnding: currentChapter.isEnding,
                })}
                className="scene-compact"
              />
            </div>

            <section className="py-8" aria-label={t('Current preview chapter')} aria-live="polite">
              <p className="text-center text-sm text-muted">
                {t('Step {step}', { step: history.length })}
              </p>

              <h3 className="mt-3 break-words text-center font-serif text-3xl text-ink">
                {tc(currentChapter.title)}
              </h3>

              <div className="mt-8 whitespace-pre-wrap break-words text-base leading-loose text-ink sm:text-lg">
                {tc(currentChapter.body)}
              </div>
            </section>

            <section className="border-t border-line pt-6">
              {currentChapter.isEnding ? (
                <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
                  <p className="text-sm font-semibold uppercase tracking-wider text-green-800">
                    {t('Ending reached')}
                  </p>

                  <h3 className="mt-3 font-serif text-3xl text-green-900">{t('The End')}</h3>

                  <p className="mt-3 text-sm leading-relaxed text-green-800">
                    {t(
                      'You have reached an ending in this story. Restart the preview to explore another path.',
                    )}
                  </p>

                  {currentChoices.length > 0 && (
                    <div className="mt-4 text-left">
                      <Alert variant="warning">
                        {t(
                          'This ending contains outgoing choices. Review the chapter before publishing.',
                        )}
                      </Alert>
                    </div>
                  )}
                </div>
              ) : currentChoices.length === 0 ? (
                <Alert variant="warning" title={t('Incomplete story path')}>
                  {t(
                    'This chapter is not an ending and does not contain any choices. Return to the editor to continue building this path.',
                  )}
                </Alert>
              ) : (
                <>
                  <h3 className="text-center font-serif text-xl text-ink">
                    {t('What will you do?')}
                  </h3>

                  <div className="mt-5 space-y-3">
                    {currentChoices.map((choice) => {
                      const targetExists = chapters.some(
                        (chapter) => chapter.id === choice.targetChapterId,
                      );

                      return (
                        <div key={choice.id}>
                          <Button
                            className="w-full whitespace-normal break-words"
                            disabled={!targetExists}
                            onClick={() => handleChoice(choice)}
                          >
                            {tc(choice.label)}
                          </Button>

                          {!targetExists && (
                            <p className="mt-2 text-sm text-danger">
                              {t('This choice points to an unavailable chapter.')}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </section>

            <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
              <Button variant="secondary" disabled={history.length <= 1} onClick={handleBack}>
                {'\u2190'} {t('Previous chapter')}
              </Button>

              <Button variant="secondary" onClick={handleRestart}>
                {t('Restart preview')}
              </Button>
            </footer>
          </>
        )}
      </Card>

      <Card>
        <h3 className="font-serif text-xl text-ink">{t('Preview path')}</h3>

        {history.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t('No chapters have been visited.')}</p>
        ) : (
          <ol className="mt-4 flex flex-wrap items-center gap-2">
            {history.map((chapterId, index) => {
              const chapter = chapters.find((item) => item.id === chapterId);

              const active = index === history.length - 1;

              return (
                <li key={`${chapterId}-${index}`} className="flex items-center gap-2">
                  {index > 0 && (
                    <span className="text-muted" aria-hidden="true">
                      {'\u2192'}
                    </span>
                  )}

                  <span
                    aria-current={active ? 'step' : undefined}
                    className={`rounded-lg px-3 py-2 text-sm ${
                      active ? 'bg-plum text-paper' : 'bg-lilac text-plum'
                    }`}
                  >
                    {chapter?.title || t('Unavailable chapter')}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </Card>
    </div>
  );
}
