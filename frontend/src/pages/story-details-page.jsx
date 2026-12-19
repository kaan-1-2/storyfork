
import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { storiesApi } from '../api/stories.js';
import { playthroughsApi } from '../api/playthroughs.js';
import { useAuth } from '../features/auth/auth-context.js';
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

async function findProgress(storyId, signal) {
  let page = 1;

  while (true) {
    const result = await playthroughsApi.listProgress(
      { page, pageSize: 50 },
      { signal },
    );

    const progress = result.data.find(
      (entry) => entry.story.id === storyId,
    );

    if (progress) return progress;

    if (page >= result.pagination.totalPages) {
      return null;
    }

    page += 1;
  }
}

function ReadingActions({ storyId, user }) {
  const navigate = useNavigate();

  const loadProgress = useCallback(
    (signal) => findProgress(storyId, signal),
    [storyId],
  );

  const progressQuery = useApiQuery(loadProgress, {
    enabled: Boolean(user),
  });

  const [pending, setPending] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const requestId = useRef(null);
  const actionLock = useRef(false);

  const progress = progressQuery.data;

  async function startReading() {
    if (actionLock.current) return;

    actionLock.current = true;
    setPending(true);
    setConfirmOpen(false);
    setRequestError('');

    try {
      requestId.current ??= crypto.randomUUID();

      const run = await playthroughsApi.start(
        storyId,
        requestId.current,
      );

      requestId.current = null;

      navigate(`/read/${encodeURIComponent(run.id)}`);
    } catch (error) {
      setRequestError(
        error.message || 'Unable to start reading. Please try again.',
      );
    } finally {
      actionLock.current = false;
      setPending(false);
    }
  }

  if (!user) {
    const returnTo = `/stories/${encodeURIComponent(storyId)}`;

    return (
      <div className="space-y-3">
        <p className="text-muted">
          Sign in to start reading and save your progress.
        </p>

        <ButtonLink
          to={`/login?returnTo=${encodeURIComponent(returnTo)}`}
        >
          Sign in to read
        </ButtonLink>
      </div>
    );
  }

  if (progressQuery.loading) {
    return <LoadingState message="Checking reading progress..." />;
  }

  if (progressQuery.error) {
    return (
      <ErrorState
        title="Unable to load reading progress"
        message={progressQuery.error.message}
        onRetry={progressQuery.retry}
      />
    );
  }

  return (
    <div className="space-y-4">
      {requestError && (
        <Alert variant="error">{requestError}</Alert>
      )}

      {progress && (
        <Alert variant="info">
          {progress.status === 'completed'
            ? 'You have completed this story.'
            : `Your progress is saved. ${progress.step} choices made.`}
        </Alert>
      )}

      <div className="flex flex-wrap gap-3">
        {!progress ? (
          <Button
            disabled={pending}
            onClick={startReading}
          >
            {pending
              ? 'Starting...'
              : requestError
                ? 'Retry start'
                : 'Start reading'}
          </Button>
        ) : (
          <>
            <Button
              disabled={pending || Boolean(requestError)}
              onClick={() =>
                navigate(
                  `/read/${encodeURIComponent(progress.playthroughId)}`,
                )
              }
            >
              {progress.status === 'completed'
                ? 'View ending'
                : 'Resume reading'}
            </Button>

            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => {
                if (requestError) {
                  startReading();
                } else {
                  setConfirmOpen(true);
                }
              }}
            >
              {pending
                ? 'Starting...'
                : requestError
                  ? 'Retry restart'
                  : 'Restart story'}
            </Button>
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Restart this story?"
        description="A new reading journey will begin. Your previous playthrough will remain saved."
        confirmLabel="Restart story"
        variant="primary"
        pending={pending}
        onConfirm={startReading}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

function StoryDetailsContent({ storyId }) {
  const { user } = useAuth();

  const loadStory = useCallback(
    (signal) => storiesApi.getStory(storyId, { signal }),
    [storyId],
  );

  const loadCatalogue = useCallback(
    (signal) => storiesApi.getCatalogue({ signal }),
    [],
  );

  const storyQuery = useApiQuery(loadStory);
  const catalogueQuery = useApiQuery(loadCatalogue);

  if (storyQuery.loading || catalogueQuery.loading) {
    return <LoadingState message="Loading story..." />;
  }

  if (storyQuery.error?.status === 404) {
    return (
      <EmptyState
        title="Story not found"
        description="This story is no longer available."
        action={
          <ButtonLink to="/stories">
            Explore stories
          </ButtonLink>
        }
      />
    );
  }

  const error = storyQuery.error || catalogueQuery.error;

  if (error) {
    return (
      <ErrorState
        title="Unable to load story"
        message={error.message}
        onRetry={() => {
          storyQuery.retry();
          catalogueQuery.retry();
        }}
      />
    );
  }

  const story = storyQuery.data;
  const catalogue = catalogueQuery.data;

  if (!story || !catalogue) {
    return (
      <EmptyState
        title="Story unavailable"
        description="The requested story could not be loaded."
      />
    );
  }

  const genre = catalogue.genres.find(
    (item) => item.key === story.genre,
  );

  const cover = catalogue.covers.find(
    (item) => item.key === story.coverKey,
  );

  const publishedDate = story.publishedAt
    ? new Intl.DateTimeFormat('en', {
        dateStyle: 'long',
      }).format(new Date(story.publishedAt))
    : null;

  return (
    <div className="space-y-6">
      <Card>
        <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <div className="overflow-hidden rounded-2xl bg-lilac">
            {cover ? (
              <img
                src={cover.url}
                alt=""
                className="h-full min-h-56 w-full object-cover"
              />
            ) : (
              <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-plum">
                <span className="brand-mark">Y</span>
                <span className="font-serif text-xl">
                  StoryFork
                </span>
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-5">
            <span className="inline-flex rounded-full bg-lilac px-3 py-1 text-sm font-semibold text-plum">
              {genre?.label || story.genre}
            </span>

            <h1 className="break-words font-serif text-3xl font-bold text-ink sm:text-4xl">
              {story.title}
            </h1>

            <div className="space-y-1 text-sm text-muted">
              <p>
                By {story.author?.displayName || 'Unknown author'}
              </p>

              {publishedDate && (
                <p>Published {publishedDate}</p>
              )}
            </div>

            <p className="whitespace-pre-wrap break-words leading-7 text-ink">
              {story.description}
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-line bg-paper p-4">
                <p className="text-sm text-muted">
                  Chapters
                </p>
                <p className="text-2xl font-semibold text-ink">
                  {story.chapterCount}
                </p>
              </div>

              <div className="rounded-xl border border-line bg-paper p-4">
                <p className="text-sm text-muted">
                  Endings
                </p>
                <p className="text-2xl font-semibold text-ink">
                  {story.endingCount}
                </p>
              </div>
            </div>

            <div className="border-t border-line pt-5">
              <ReadingActions
                key={`${story.id}:${user?.id || 'guest'}`}
                storyId={story.id}
                user={user}
              />
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function StoryDetailsPage() {
  const { storyId } = useParams();

  return (
    <div className="page-width space-y-6 py-8 sm:py-12">
      <Link to="/stories" className="text-link">
        ← Back to stories
      </Link>

      <StoryDetailsContent
        key={storyId}
        storyId={storyId}
      />
    </div>
  );
}
