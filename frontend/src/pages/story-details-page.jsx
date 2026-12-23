import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { coverOf } from '../components/story-cover.js';
import { storiesApi } from '../api/stories.js';
import { playthroughsApi } from '../api/playthroughs.js';
import { useAuth } from '../features/auth/auth-context.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { ConfirmDialog } from '../components/confirm-dialog.jsx';
import { FavoriteAction } from '../features/personal/saved-actions.jsx';
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/ui.jsx';
import { useI18n } from '../i18n/i18n-context.js';

async function findProgress(storyId, signal) {
  let page = 1;

  while (true) {
    const result = await playthroughsApi.listProgress({ page, pageSize: 50 }, { signal });

    const progress = result.data.find((entry) => entry.story.id === storyId);

    if (progress) return progress;

    if (page >= result.pagination.totalPages) {
      return null;
    }

    page += 1;
  }
}

function ReadingActions({ storyId, user }) {
  const navigate = useNavigate();
  const { t } = useI18n();

  const loadProgress = useCallback((signal) => findProgress(storyId, signal), [storyId]);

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

      const run = await playthroughsApi.start(storyId, requestId.current);

      requestId.current = null;

      navigate(`/read/${encodeURIComponent(run.id)}`);
    } catch (error) {
      setRequestError(error.message || 'Unable to start reading. Please try again.');
    } finally {
      actionLock.current = false;
      setPending(false);
    }
  }

  if (!user) {
    const returnTo = `/stories/${encodeURIComponent(storyId)}`;

    return (
      <div className="space-y-3">
        <p className="text-muted">{t('Sign in to start reading and save your progress.')}</p>

        <ButtonLink to={`/login?returnTo=${encodeURIComponent(returnTo)}`}>
          {t('Sign in to read')}
        </ButtonLink>
      </div>
    );
  }

  if (progressQuery.loading) {
    return <LoadingState message={t('Checking reading progress...')} />;
  }

  if (progressQuery.error) {
    return (
      <ErrorState
        title={t('Unable to load reading progress')}
        message={progressQuery.error.message}
        onRetry={progressQuery.retry}
      />
    );
  }

  return (
    <div className="space-y-4">
      {requestError && <Alert variant="error">{t(requestError)}</Alert>}

      {progress && (
        <Alert variant="info">
          {progress.status === 'completed'
            ? t('You have completed this story.')
            : t('Your progress is saved. Choices made: {count}.', { count: progress.step })}
        </Alert>
      )}

      <div className="flex flex-wrap gap-3">
        {!progress ? (
          <Button disabled={pending} onClick={startReading}>
            {pending ? t('Starting...') : requestError ? t('Retry start') : t('Start reading')}
          </Button>
        ) : (
          <>
            <Button
              disabled={pending || Boolean(requestError)}
              onClick={() => navigate(`/read/${encodeURIComponent(progress.playthroughId)}`)}
            >
              {progress.status === 'completed' ? t('View ending') : t('Resume reading')}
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
              {pending ? t('Starting...') : requestError ? t('Retry restart') : t('Restart story')}
            </Button>
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={t('Restart this story?')}
        description={t(
          'A new reading journey will begin. Your previous playthrough will remain saved.',
        )}
        confirmLabel={t('Restart story')}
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
  const { t, tc, locale } = useI18n();

  const loadStory = useCallback((signal) => storiesApi.getStory(storyId, { signal }), [storyId]);

  const loadCatalogue = useCallback((signal) => storiesApi.getCatalogue({ signal }), []);

  const storyQuery = useApiQuery(loadStory);
  const catalogueQuery = useApiQuery(loadCatalogue);

  if (storyQuery.loading || catalogueQuery.loading) {
    return <LoadingState message={t('Loading story...')} />;
  }

  if (storyQuery.error?.status === 404) {
    return (
      <EmptyState
        title={t('Story not found')}
        description={t('This story is no longer available.')}
        action={<ButtonLink to="/stories">{t('Explore stories')}</ButtonLink>}
      />
    );
  }

  const error = storyQuery.error || catalogueQuery.error;

  if (error) {
    return (
      <ErrorState
        title={t('Unable to load story')}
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
        title={t('Story unavailable')}
        description={t('The requested story could not be loaded.')}
      />
    );
  }

  const genre = catalogue.genres.find((item) => item.key === story.genre);

  const cover = coverOf(story, catalogue.covers);

  const publishedDate = story.publishedAt
    ? new Intl.DateTimeFormat(locale, {
        dateStyle: 'long',
      }).format(new Date(story.publishedAt))
    : null;

  return (
    <div className="space-y-6">
      <Card>
        <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <div className="overflow-hidden rounded-2xl bg-lilac">
            {cover ? (
              <img src={cover} alt="" className="h-full min-h-56 w-full object-cover" />
            ) : (
              <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-plum">
                <img src="/logo.svg" alt="" className="h-20 w-20" />
                <span className="font-serif text-xl">StoryFork</span>
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-5">
            <span className="inline-flex rounded-full bg-lilac px-3 py-1 text-sm font-semibold text-plum">
              {genre ? t(genre.label) : story.genre}
            </span>

            <h1 className="break-words font-serif text-3xl font-bold text-ink sm:text-4xl">
              {tc(story.title)}
            </h1>

            <div className="space-y-1 text-sm text-muted">
              <p>
                {t('By {author}', { author: story.author?.displayName || t('Unknown author') })}
              </p>

              {publishedDate && <p>{t('Published {date}', { date: publishedDate })}</p>}
            </div>

            <p className="whitespace-pre-wrap break-words leading-7 text-ink">
              {tc(story.description)}
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-line bg-paper p-4">
                <p className="text-sm text-muted">{t('Chapters')}</p>
                <p className="text-2xl font-semibold text-ink">{story.chapterCount}</p>
              </div>

              <div className="rounded-xl border border-line bg-paper p-4">
                <p className="text-sm text-muted">{t('Endings')}</p>
                <p className="text-2xl font-semibold text-ink">{story.endingCount}</p>
              </div>
            </div>

            <div className="border-t border-line pt-5">
              <div className="mb-5">
                <FavoriteAction storyId={story.id} />
              </div>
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
  const { t } = useI18n();

  return (
    <div className="page-width space-y-6 py-8 sm:py-12">
      <Link to="/stories" className="text-link">
        ← {t('Back to stories')}
      </Link>

      <StoryDetailsContent key={storyId} storyId={storyId} />
    </div>
  );
}
