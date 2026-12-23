import { useRef, useState } from 'react';

import { storiesApi } from '../api/stories.js';
import { Alert, Button, Card } from './ui.jsx';
import { ConfirmDialog } from './confirm-dialog.jsx';
import { useI18n } from '../i18n/i18n-context.js';

const ISSUE_TITLES = {
  MISSING_START: 'Missing start chapter',
  NO_ENDING: 'Missing ending',
  INVALID_TARGET: 'Invalid choice target',
  ENDING_HAS_CHOICES: 'Ending contains choices',
  INVALID_CHOICE_COUNT: 'Invalid choice count',
  UNREACHABLE_CHAPTER: 'Unreachable chapter',
  CYCLE: 'Circular story path',
  PATH_WITHOUT_ENDING: 'Path without an ending',
};

export function StoryValidation({
  graph,
  initialResult = null,
  onResult,
  disabled = false,
  onSelectChapter,
  onPublished,
  onBusyChange,
}) {
  const { t, tc } = useI18n();
  const { story, chapters, choices } = graph;

  const [result, setResult] = useState(initialResult);
  const [validating, setValidating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [requestError, setRequestError] = useState('');

  const actionLock = useRef(false);

  const busy = validating || publishing;
  const published = story.status === 'published';

  function findChapter(issue) {
    const chapter = chapters.find((item) => item.id === issue.resourceId);

    if (chapter) {
      return chapter;
    }

    const choice = choices.find((item) => item.id === issue.resourceId);

    return chapters.find((item) => item.id === choice?.chapterId);
  }

  async function handleValidate() {
    if (disabled || actionLock.current || published) {
      return;
    }

    actionLock.current = true;
    setValidating(true);
    onBusyChange?.(true);
    setRequestError('');
    setResult(null);

    try {
      const response = await storiesApi.validateStory(story.id);

      setResult(response);
      onResult?.(response);
    } catch (error) {
      setRequestError(error.message || 'Story validation failed.');
    } finally {
      actionLock.current = false;
      setValidating(false);
      onBusyChange?.(false);
    }
  }

  function openPublishDialog() {
    if (disabled || busy || !result?.valid || published) {
      return;
    }

    setRequestError('');
    setConfirmOpen(true);
    onBusyChange?.(true);
  }

  function closePublishDialog() {
    if (!actionLock.current) {
      setConfirmOpen(false);
      onBusyChange?.(false);
    }
  }

  async function handlePublish() {
    if (actionLock.current || !confirmOpen || !result?.valid || published) {
      return;
    }

    actionLock.current = true;
    setPublishing(true);
    setRequestError('');

    let savedStory;

    try {
      savedStory = await storiesApi.publishStory(story.id);
    } catch (error) {
      setRequestError(error.message || 'The story could not be published.');

      setResult(null);
    } finally {
      actionLock.current = false;
      setPublishing(false);
      setConfirmOpen(false);
      onBusyChange?.(false);
    }

    if (savedStory) {
      onPublished(savedStory);
    }
  }

  if (published) {
    return (
      <Card>
        <Alert variant="success" title={t('Story published')}>
          {t('Your story is available to readers. Chapters and choices are now locked.')}
        </Alert>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="font-serif text-2xl text-ink">{t('Story validation')}</h2>

      <p className="mt-2 text-sm leading-relaxed text-muted">
        {t('Check your story for incomplete paths and structural issues before publishing.')}
      </p>

      {requestError && (
        <div className="mt-5">
          <Alert variant="error" title={t('Request failed')}>
            {t(requestError)}
          </Alert>
        </div>
      )}

      <div className="mt-5">
        <Button
          variant="secondary"
          onClick={handleValidate}
          disabled={disabled || busy || confirmOpen}
        >
          {validating ? t('Validating...') : t('Validate story')}
        </Button>
      </div>

      {result && (
        <div className="mt-6" aria-live="polite">
          {result.valid ? (
            <Alert variant="success" title={t('Your story is ready to publish')}>
              {t('All validation checks passed. No issues were found.')}
            </Alert>
          ) : (
            <div className="space-y-4">
              <Alert
                variant="error"
                title={t('{count} validation issues found', { count: result.issues.length })}
              >
                {t('Resolve these issues before publishing.')}
              </Alert>

              <ul className="space-y-3">
                {result.issues.map((issue, index) => {
                  const chapter = findChapter(issue);

                  return (
                    <li
                      key={`${issue.code}-${issue.resourceId}-${index}`}
                      className="rounded-xl border border-line p-4"
                    >
                      <p className="font-semibold text-danger">
                        {ISSUE_TITLES[issue.code] ? t(ISSUE_TITLES[issue.code]) : issue.code}
                      </p>

                      <p className="mt-2 break-words text-sm text-muted">{t(issue.message)}</p>

                      {chapter && (
                        <Button
                          variant="secondary"
                          className="mt-3"
                          disabled={disabled || busy}
                          onClick={() => onSelectChapter(chapter.id)}
                        >
                          {t('View chapter: {title}', { title: tc(chapter.title) })}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 border-t border-line pt-6">
        <Button
          className="w-full sm:w-auto"
          onClick={openPublishDialog}
          disabled={disabled || busy || confirmOpen || !result?.valid}
        >
          {publishing ? t('Publishing...') : t('Publish story')}
        </Button>

        <p className="mt-3 text-sm leading-relaxed text-muted">
          {t(
            'Published chapters and choices cannot be modified. Story details can still be edited.',
          )}
        </p>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={t('Publish this story?')}
        description={t(
          'Your story will become publicly available. After publication, its chapters, choices and starting chapter cannot be changed.',
        )}
        confirmLabel={t('Publish story')}
        cancelLabel={t('Keep as draft')}
        variant="primary"
        pending={publishing}
        onConfirm={handlePublish}
        onCancel={closePublishDialog}
      />
    </Card>
  );
}
