import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/client.js';
import { communityApi } from '../api/community.js';
import { useAuth } from '../features/auth/auth-context.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { useCommunityReading } from '../features/community/use-community-reading.js';
import { PartCard } from '../features/community/community-cards.jsx';
import { ContributionForm } from '../features/community/contribution-form.jsx';
import {
  bookmarkPosition,
  communityPath,
  continuationBlocked,
  readCommunityFilters,
} from '../features/community/community-state.js';
import { CinematicScene } from '../components/scenes/cinematic-scene.jsx';
import { pickScene, SCENE_META } from '../components/scenes/scene-picker.js';
import { useI18n } from '../i18n/i18n-context.js';
import { ConfirmDialog } from '../components/confirm-dialog.jsx';
import { Pagination } from '../components/pagination.jsx';
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/ui.jsx';

function CommunityReadingContent({ storyId, partId, renderBookmarkAction }) {
  const { t, tc } = useI18n();
  const auth = useAuth();
  const identity = auth.user || auth.lastUser;
  const viewerId = identity?.id ?? null;
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const { page } = readCommunityFilters(params);
  const [draft, setDraft] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletePending, setDeletePending] = useState(false);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState(() =>
    typeof location.state?.communityNotice === 'string' ? location.state.communityNotice : '',
  );
  const deleting = useRef(false);
  const readingContent = useRef(null);
  const restoreFocus = useRef(true);

  const loadReading = useCallback(
    async (signal) => {
      // A different viewer needs freshly computed permissions even on a public route.
      void viewerId;
      if (!partId) return { story: await communityApi.getOpening(storyId, { signal }), parts: [] };
      const result = await communityApi.getPath(partId, { signal });
      if (result.story.id.toLowerCase() !== storyId.toLowerCase()) {
        throw new ApiError('This path does not belong to this story.', {
          status: 404,
          code: 'NOT_FOUND',
        });
      }
      return result;
    },
    [storyId, partId, viewerId],
  );
  const reading = useCommunityReading(loadReading);
  const data = reading.data;
  const children = useApiQuery(
    useCallback(
      (signal) => {
        void viewerId;
        return communityApi.listChildren(
          storyId,
          { parentPartId: partId, page, pageSize: 12 },
          { signal },
        );
      },
      [storyId, partId, page, viewerId],
    ),
    { enabled: Boolean(data) && !reading.error },
  );
  const missing = [400, 404].includes(reading.error?.status) || children.error?.status === 404;
  const available = Boolean(data) && !missing && !reading.error;
  const current = data?.parts.at(-1) ?? null;
  const reason = continuationBlocked(current);
  const signedIn = auth.status === 'authenticated';
  const canCreate = available && !reason && (!current || current.canContinue);
  const refreshing = reading.loading || deletePending;
  const signInPath = `/login?returnTo=${encodeURIComponent(location.pathname + location.search)}`;

  useEffect(() => {
    if (restoreFocus.current && !draft && !reading.loading) {
      restoreFocus.current = false;
      readingContent.current?.focus();
    }
  }, [draft, reading.loading]);

  const pagination = children.data?.pagination;
  useEffect(() => {
    if (!pagination || page <= Math.max(1, pagination.totalPages)) return;
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (pagination.totalPages > 1) next.set('page', String(pagination.totalPages));
        else next.delete('page');
        return next;
      },
      { replace: true },
    );
  }, [pagination, page, setParams]);

  function refresh() {
    reading.retry();
    children.retry();
  }
  function saved(message) {
    restoreFocus.current = true;
    setDraft(null);
    setNotice(message);
    refresh();
  }
  function startDraft(mode, part = null) {
    if (draft || !signedIn || refreshing) return;
    setNotice('');
    setActionError('');
    setDraft({ mode, part, writerId: auth.user.id });
  }
  async function confirmDelete() {
    if (!deleteTarget || deleting.current) return;
    const target = deleteTarget;
    deleting.current = true;
    setDeletePending(true);
    // Close the native dialog before a request can open the shared session-recovery UI.
    setDeleteTarget(null);
    setActionError('');
    setNotice('');
    try {
      await communityApi.deletePart(target.id);
      setNotice('Your part was removed. Its place and later continuations remain readable.');
    } catch (error) {
      setActionError(
        `${t('Deletion was not confirmed.')} ${error.message} ${t('Refresh this path before trying again.')}`,
      );
    } finally {
      deleting.current = false;
      setDeletePending(false);
      restoreFocus.current = true;
      refresh();
    }
  }

  const formPermission =
    draft?.mode === 'edit'
      ? Boolean(data?.parts.find((part) => part.id === draft.part.id)?.canEdit)
      : canCreate;

  const sceneSource =
    current && current.status === 'published'
      ? { title: current.title, body: current.body, isEnding: current.isEnding }
      : data && { title: data.story.title, body: data.story.openingBody, genre: data.story.genre };
  const scene = available && sceneSource ? pickScene(sceneSource) : null;

  return (
    <div className={scene ? `reading-room mood-${SCENE_META[scene].mood}` : undefined}>
      <div className="page-width py-10 sm:py-16">
        <ButtonLink to="/community" variant="secondary">
          ← {t('All shared stories')}
        </ButtonLink>
        <div ref={readingContent} tabIndex={-1} className="mt-8 outline-none">
          {reading.loading ? (
            <LoadingState
              message={data ? t('Refreshing this path...') : t('Opening the story...')}
            />
          ) : missing ? (
            <EmptyState
              title={t('Story or path unavailable')}
              description={t(
                'This opening may be hidden, removed, or linked to a different story. Your unsaved writing, if any, is kept below.',
              )}
              action={
                <Button variant="secondary" onClick={refresh}>
                  {t('Check again')}
                </Button>
              }
            />
          ) : reading.error ? (
            <ErrorState
              title={t('This path could not be loaded')}
              message={reading.error.message}
              onRetry={refresh}
            />
          ) : (
            data && (
              <>
                <header className="mb-6">
                  <figure key={scene} className="scene scene-live">
                    <CinematicScene scene={scene} tension={0.4} />
                    <figcaption className="scene-caption">
                      <p className="eyebrow">{t('Stories we write together')}</p>
                      <h1 className="mt-3 max-w-3xl break-words font-serif text-4xl font-bold leading-tight text-white sm:text-5xl">
                        {tc(data.story.title)}
                      </h1>
                    </figcaption>
                  </figure>
                  <p className="mt-6 max-w-3xl text-lg leading-relaxed text-muted">
                    {tc(data.story.description)}
                  </p>
                  {data.story.sourceStory && (
                    <p className="mt-4 rounded-xl border border-amber/40 bg-amber/10 px-4 py-3 text-sm text-ink">
                      {t('This story continues the ending "{ending}" of', {
                        ending: tc(data.story.sourceStory.endingTitle),
                      })}{' '}
                      <Link
                        className="font-semibold text-plum underline"
                        to={`/stories/${encodeURIComponent(data.story.sourceStory.id)}`}
                      >
                        {tc(data.story.sourceStory.title)}
                      </Link>
                      .
                    </p>
                  )}
                  {renderBookmarkAction && (
                    <div className="mt-6">
                      {renderBookmarkAction(bookmarkPosition(data.story.id, current))}
                    </div>
                  )}
                </header>
                <p className="mb-6 max-w-3xl leading-relaxed text-muted">
                  {t(
                    "Read an existing continuation to follow its author's path, or write a new continuation to start another branch. Each part keeps its writer's name.",
                  )}
                </p>
                <nav
                  aria-label={t('Reading path')}
                  className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted"
                >
                  <Link
                    className="text-link inline-flex min-h-11 items-center"
                    to={communityPath(data.story.id)}
                    aria-current={!current ? 'page' : undefined}
                  >
                    {t('Opening')}
                  </Link>
                  {data.parts.map((part) => (
                    <span key={part.id} className="inline-flex items-center gap-2">
                      <span aria-hidden="true">/</span>
                      <Link
                        className="text-link inline-flex min-h-11 items-center"
                        to={communityPath(data.story.id, part.id)}
                        aria-current={part.id === current?.id ? 'page' : undefined}
                      >
                        {t('Part {depth}', { depth: part.depth })}
                      </Link>
                    </span>
                  ))}
                </nav>
                {notice && (
                  <div className="mb-6">
                    <Alert variant="success">{t(notice)}</Alert>
                  </div>
                )}
                {actionError && (
                  <div className="mb-6">
                    <Alert variant="error">{actionError}</Alert>
                  </div>
                )}
                <div
                  className="mx-auto max-w-[72ch] space-y-6"
                  aria-label={t('Selected story path')}
                >
                  <Card>
                    <p className="eyebrow">{t('The shared opening')}</p>
                    <h2 className="mt-3 font-serif text-3xl">{t('Where it begins')}</h2>
                    <p className="mt-2 text-sm text-muted">
                      {t('By {author}', { author: data.story.author.displayName })}
                    </p>
                    <p className="mt-5 whitespace-pre-wrap break-words font-serif text-lg leading-8 [overflow-wrap:anywhere]">
                      {tc(data.story.openingBody)}
                    </p>
                    {current && (
                      <Link
                        className="button button-secondary mt-5"
                        to={communityPath(data.story.id)}
                      >
                        {t('Choose another beginning')}
                      </Link>
                    )}
                  </Card>
                  {data.parts.map((part) => (
                    <PartCard
                      key={part.id}
                      part={part}
                      storyId={data.story.id}
                      full
                      current={part.id === current?.id}
                      onEdit={(target) => startDraft('edit', target)}
                      onDelete={setDeleteTarget}
                      managingDisabled={Boolean(draft) || refreshing || !signedIn}
                    />
                  ))}
                </div>
                {reason && (
                  <div className="mt-8">
                    <Alert
                      variant="info"
                      title={
                        current?.isEnding
                          ? t('An ending to this path')
                          : t('This part cannot be continued')
                      }
                    >
                      {t(reason)}
                    </Alert>
                  </div>
                )}
                {!draft && !reason && (
                  <Card className="mt-8">
                    <h2 className="font-serif text-2xl">
                      {t('Take the story in a new direction')}
                    </h2>
                    <p className="mt-3 leading-relaxed text-muted">
                      {current
                        ? t(
                            'Write an alternative continuation of part {depth}. Existing branches will stay unchanged.',
                            { depth: current.depth },
                          )
                        : t('Add the first part of your own branch from this opening.')}
                    </p>
                    <div className="mt-5">
                      {auth.status === 'loading' ? (
                        <p role="status">{t('Checking your session...')}</p>
                      ) : auth.status === 'error' ? (
                        <ErrorState
                          title={t('Your session could not be checked')}
                          message={t(auth.error)}
                          onRetry={auth.retry}
                        />
                      ) : signedIn ? (
                        <Button
                          disabled={!canCreate || refreshing}
                          onClick={() => startDraft('create')}
                        >
                          {t('Write a new continuation')}
                        </Button>
                      ) : (
                        <ButtonLink to={signInPath}>
                          {t('Sign in to write a continuation')}
                        </ButtonLink>
                      )}
                    </div>
                  </Card>
                )}
              </>
            )
          )}
        </div>

        {draft && (
          <div className="mx-auto max-w-3xl">
            <ContributionForm
              storyId={storyId}
              mode={draft.mode}
              part={draft.part}
              parentPart={current}
              writerId={draft.writerId}
              contextAvailable={available}
              refreshing={refreshing}
              permission={formPermission}
              onRefresh={refresh}
              onClose={() => {
                restoreFocus.current = true;
                setDraft(null);
              }}
              onSaved={saved}
            />
          </div>
        )}

        {available && !reading.loading && (
          <section
            className="mt-10"
            aria-labelledby="continuations-title"
            aria-busy={children.loading}
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 id="continuations-title" className="font-serif text-3xl">
                {current
                  ? t('Continue reading after part {depth}', { depth: current.depth })
                  : t('Choose an existing continuation')}
              </h2>
              <p role="status" className="text-sm text-muted">
                {!children.loading &&
                  !children.error &&
                  children.data &&
                  (children.data.pagination.total === 1
                    ? t('1 path')
                    : t('{count} paths', { count: children.data.pagination.total }))}
              </p>
            </div>
            {children.loading ? (
              <LoadingState message={t('Loading continuations...')} />
            ) : children.error ? (
              <ErrorState
                title={t('Continuations could not be loaded')}
                message={children.error.message}
                onRetry={refresh}
              />
            ) : children.data?.data.length ? (
              <>
                <div className="grid gap-5 md:grid-cols-2">
                  {children.data.data.map((part) => (
                    <PartCard key={part.id} part={part} storyId={storyId} />
                  ))}
                </div>
                <Pagination
                  {...children.data.pagination}
                  onPageChange={(nextPage) =>
                    setParams((previous) => {
                      const next = new URLSearchParams(previous);
                      if (nextPage === 1) next.delete('page');
                      else next.set('page', String(nextPage));
                      return next;
                    })
                  }
                />
              </>
            ) : (
              <EmptyState
                title={
                  current?.isEnding ? t('This path ends here') : t('No continuations here yet')
                }
                description={
                  reason
                    ? t('Return to an earlier part to choose another path.')
                    : t('You can be the first to imagine what happens next.')
                }
              />
            )}
          </section>
        )}
        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title={t('Remove your part?')}
          description={t(
            "Its text will become a placeholder. Other writers' continuations stay readable. This cannot be undone.",
          )}
          confirmLabel={t('Remove my part')}
          cancelLabel={t('Keep my part')}
          pending={deletePending}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </div>
  );
}

export function CommunityReadingPage({ renderBookmarkAction }) {
  const { storyId, partId } = useParams();
  return (
    <CommunityReadingContent
      key={`${storyId}:${partId || ''}`}
      storyId={storyId}
      partId={partId || null}
      renderBookmarkAction={renderBookmarkAction}
    />
  );
}
