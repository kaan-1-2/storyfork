
import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { playthroughsApi } from '../api/playthroughs.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { ConfirmDialog } from '../components/confirm-dialog.jsx';
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/ui.jsx';

function ReaderContent({ playthroughId }) {
  const navigate = useNavigate();

  const loadRun = useCallback(
    (signal) => playthroughsApi.get(playthroughId, { signal }),
    [playthroughId],
  );

  const runQuery = useApiQuery(loadRun);

  const [updatedRun, setUpdatedRun] = useState(null);
  const [pending, setPending] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [retryAction, setRetryAction] = useState(null);

  const actionLock = useRef(false);
  const pendingRequest = useRef(null);
  const chapterHeading = useRef(null);

  const run = updatedRun || runQuery.data;

  function reloadProgress() {
    pendingRequest.current = null;
    setUpdatedRun(null);
    setRetryAction(null);
    setRequestError('');
    runQuery.retry();
  }

  async function submitAction(type, choiceId = null) {
    if (actionLock.current || !run) return;

    actionLock.current = true;
    setPending(true);
    setRequestError('');
    setConfirmOpen(false);

    try {
      if (!pendingRequest.current) {
        pendingRequest.current = {
          type,
          choiceId,
          expectedStep: run.step,
          clientRequestId: crypto.randomUUID(),
        };
      }

      const request = pendingRequest.current;

      if (request.type === 'restart') {
        const newRun = await playthroughsApi.start(
          run.storyId,
          request.clientRequestId,
        );

        pendingRequest.current = null;
        setRetryAction(null);

        navigate(
          `/read/${encodeURIComponent(newRun.id)}`,
          { replace: true },
        );
      } else {
        const nextRun = await playthroughsApi.choose(
          playthroughId,
          {
            choiceId: request.choiceId,
            expectedStep: request.expectedStep,
            clientRequestId: request.clientRequestId,
          },
        );

        pendingRequest.current = null;
        setRetryAction(null);
        setUpdatedRun(nextRun);

        requestAnimationFrame(() => {
          chapterHeading.current?.focus();
          window.scrollTo({ top: 0, behavior: 'instant' });
        });
      }
    } catch (error) {
      if (error.status === 404) {
        pendingRequest.current = null;
        setUnavailable(true);
      } else if (error.status === 409) {
        reloadProgress();
        setRequestError(
          'Your reading progress has changed. The latest saved progress is being loaded.',
        );
      } else {
        setRetryAction(type);
        setRequestError(
          error.message ||
            'Your request could not be completed. Please try again.',
        );
      }
    } finally {
      actionLock.current = false;
      setPending(false);
    }
  }

  if (unavailable || runQuery.error?.status === 404) {
    return (
      <EmptyState
        title="Story unavailable"
        description="This reading journey is no longer available."
        action={
          <ButtonLink to="/stories">
            Explore stories
          </ButtonLink>
        }
      />
    );
  }

  if (runQuery.loading && !updatedRun) {
    return <LoadingState message="Loading your reading journey..." />;
  }

  if (runQuery.error && !updatedRun) {
    return (
      <ErrorState
        title="Unable to load your journey"
        message={runQuery.error.message}
        onRetry={reloadProgress}
      />
    );
  }

  if (!run) {
    return (
      <EmptyState
        title="Reading journey not found"
        description="Your saved progress could not be loaded."
        action={
          <ButtonLink to="/stories">
            Explore stories
          </ButtonLink>
        }
      />
    );
  }

  const chapter = run.currentChapter;
  const completed = run.status === 'completed';

  const choices = [...(run.choices || [])].sort(
    (a, b) => a.position - b.position,
  );

  const history = [...(run.history || [])].sort(
    (a, b) => a.step - b.step,
  );

  const storyPath = `/stories/${encodeURIComponent(run.storyId)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={storyPath} className="text-link">
          ← Back to story
        </Link>

        <span
          role="status"
          className="rounded-full bg-lilac px-4 py-2 text-sm font-semibold text-plum"
        >
          {pending
            ? 'Saving progress...'
            : retryAction
              ? 'Request pending'
              : completed
                ? 'Journey completed'
                : 'Progress saved'}
        </span>
      </div>

      {requestError && (
        <Alert variant="error">
          {requestError}
        </Alert>
      )}

      {retryAction && (
        <Card>
          <div className="space-y-3">
            <p className="font-semibold text-ink">
              Your last request needs attention.
            </p>

            <p className="text-sm text-muted">
              Retrying will use the same request identifier
              to avoid duplicate progress.
            </p>

            <Button
              disabled={pending}
              onClick={() => submitAction(retryAction)}
            >
              {pending ? 'Retrying...' : 'Retry request'}
            </Button>
          </div>
        </Card>
      )}

      <Card>
        <div className="mx-auto max-w-[68ch] space-y-6 py-4 sm:py-8">
          <div className="space-y-3">
            <p className="eyebrow">
              {completed
                ? 'Your ending'
                : `Reading journey · Step ${run.step + 1}`}
            </p>

            <h1
              ref={chapterHeading}
              tabIndex={-1}
              className="break-words font-serif text-3xl font-bold text-ink sm:text-4xl"
            >
              {chapter.title}
            </h1>
          </div>

          <div className="whitespace-pre-wrap break-words font-serif text-lg leading-9 text-ink">
            {chapter.body}
          </div>

          <div className="border-t border-line pt-6">
            {completed ? (
              <div className="space-y-5">
                <div className="rounded-2xl bg-lilac p-6 text-center">
                  <p className="eyebrow">
                    Journey complete
                  </p>

                  <h2 className="mt-3 font-serif text-3xl font-bold text-plum">
                    The End
                  </h2>

                  <p className="mt-3 text-muted">
                    You reached an ending after making{' '}
                    {run.step} choices.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button
                    disabled={pending || Boolean(retryAction)}
                    onClick={() => setConfirmOpen(true)}
                  >
                    Read again
                  </Button>

                  <ButtonLink
                    to="/stories"
                    variant="secondary"
                  >
                    Explore more stories
                  </ButtonLink>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  What happens next?
                </h2>

                {choices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={pending || Boolean(retryAction)}
                    onClick={() =>
                      submitAction('choice', choice.id)
                    }
                    className="flex min-h-14 w-full items-center justify-between gap-4 rounded-xl border border-line bg-paper px-5 py-4 text-left font-semibold text-plum transition hover:border-plum hover:bg-lilac disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="min-w-0 break-words">
                      {choice.label}
                    </span>

                    <span aria-hidden="true">→</span>
                  </button>
                ))}

                {choices.length === 0 && (
                  <Alert variant="warning">
                    No choices are currently available.
                  </Alert>
                )}
              </div>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-xl font-semibold text-ink">
              Choice history
            </h2>

            <span className="text-sm text-muted">
              {history.length} choices made
            </span>
          </div>

          {history.length === 0 ? (
            <p className="text-muted">
              Your journey has just begun.
            </p>
          ) : (
            <ol className="space-y-3">
              {history.map((entry) => (
                <li
                  key={entry.step}
                  className="flex items-center gap-4 rounded-xl border border-line bg-paper p-4"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lilac font-semibold text-plum">
                    {entry.step}
                  </span>

                  <div className="min-w-0">
                    <p className="font-semibold text-ink">
                      Choice {entry.step}
                    </p>

                    <p className="text-sm text-muted">
                      {new Date(
                        entry.selectedAt,
                      ).toLocaleString()}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </Card>

      {!completed && (
        <div className="flex justify-end">
          <Button
            variant="secondary"
            disabled={pending || Boolean(retryAction)}
            onClick={() => setConfirmOpen(true)}
          >
            Restart story
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Start a new journey?"
        description="Your current playthrough will remain saved. A new playthrough will begin from the first chapter."
        confirmLabel="Restart story"
        variant="primary"
        pending={pending}
        onConfirm={() => submitAction('restart')}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export function ReaderPage() {
  const { playthroughId } = useParams();

  return (
    <div className="page-width py-8 sm:py-12">
      <ReaderContent
        key={playthroughId}
        playthroughId={playthroughId}
      />
    </div>
  );
}
