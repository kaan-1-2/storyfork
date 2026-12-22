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
  PageHeader,
} from '../components/ui.jsx';

function CommunityReadingContent({ storyId, partId, renderBookmarkAction }) {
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
        `Deletion was not confirmed. ${error.message} Refresh this path before trying again.`,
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

  return (
    <div className="page-width py-10 sm:py-16">
      <ButtonLink to="/community" variant="secondary">
        ← All shared stories
      </ButtonLink>
      <div ref={readingContent} tabIndex={-1} className="mt-8 outline-none">
        {reading.loading ? (
          <LoadingState message={data ? 'Refreshing this path...' : 'Opening the story...'} />
        ) : missing ? (
          <EmptyState
            title="Story or path unavailable"
            description="This opening may be hidden, removed, or linked to a different story. Your unsaved writing, if any, is kept below."
            action={
              <Button variant="secondary" onClick={refresh}>
                Check again
              </Button>
            }
          />
        ) : reading.error ? (
          <ErrorState
            title="This path could not be loaded"
            message={reading.error.message}
            onRetry={refresh}
          />
        ) : (
          data && (
            <>
              <PageHeader
                eyebrow="Stories we write together"
                title={data.story.title}
                description={data.story.description}
                actions={renderBookmarkAction?.(bookmarkPosition(data.story.id, current))}
              />
              <p className="mb-6 max-w-3xl leading-relaxed text-muted">
                Read an existing continuation to follow its author&apos;s path, or write a new
                continuation to start another branch. Each part keeps its writer&apos;s name.
              </p>
              <nav
                aria-label="Reading path"
                className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted"
              >
                <Link
                  className="text-link inline-flex min-h-11 items-center"
                  to={communityPath(data.story.id)}
                  aria-current={!current ? 'page' : undefined}
                >
                  Opening
                </Link>
                {data.parts.map((part) => (
                  <span key={part.id} className="inline-flex items-center gap-2">
                    <span aria-hidden="true">/</span>
                    <Link
                      className="text-link inline-flex min-h-11 items-center"
                      to={communityPath(data.story.id, part.id)}
                      aria-current={part.id === current?.id ? 'page' : undefined}
                    >
                      Part {part.depth}
                    </Link>
                  </span>
                ))}
              </nav>
              {notice && (
                <div className="mb-6">
                  <Alert variant="success">{notice}</Alert>
                </div>
              )}
              {actionError && (
                <div className="mb-6">
                  <Alert variant="error">{actionError}</Alert>
                </div>
              )}
              <div className="mx-auto max-w-[72ch] space-y-6" aria-label="Selected story path">
                <Card>
                  <p className="eyebrow">The shared opening</p>
                  <h2 className="mt-3 font-serif text-3xl">Where it begins</h2>
                  <p className="mt-2 text-sm text-muted">By {data.story.author.displayName}</p>
                  <p className="mt-5 whitespace-pre-wrap break-words font-serif text-lg leading-8 [overflow-wrap:anywhere]">
                    {data.story.openingBody}
                  </p>
                  {current && (
                    <Link
                      className="button button-secondary mt-5"
                      to={communityPath(data.story.id)}
                    >
                      Choose another beginning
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
                      current?.isEnding ? 'An ending to this path' : 'This part cannot be continued'
                    }
                  >
                    {reason}
                  </Alert>
                </div>
              )}
              {!draft && !reason && (
                <Card className="mt-8">
                  <h2 className="font-serif text-2xl">Take the story in a new direction</h2>
                  <p className="mt-3 leading-relaxed text-muted">
                    {current
                      ? `Write an alternative continuation of part ${current.depth}. Existing branches will stay unchanged.`
                      : 'Add the first part of your own branch from this opening.'}
                  </p>
                  <div className="mt-5">
                    {auth.status === 'loading' ? (
                      <p role="status">Checking your session...</p>
                    ) : auth.status === 'error' ? (
                      <ErrorState
                        title="Your session could not be checked"
                        message={auth.error}
                        onRetry={auth.retry}
                      />
                    ) : signedIn ? (
                      <Button
                        disabled={!canCreate || refreshing}
                        onClick={() => startDraft('create')}
                      >
                        Write a new continuation
                      </Button>
                    ) : (
                      <ButtonLink to={signInPath}>Sign in to write a continuation</ButtonLink>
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
                ? `Continue reading after part ${current.depth}`
                : 'Choose an existing continuation'}
            </h2>
            <p role="status" className="text-sm text-muted">
              {!children.loading &&
                !children.error &&
                children.data &&
                `${children.data.pagination.total} ${children.data.pagination.total === 1 ? 'path' : 'paths'}`}
            </p>
          </div>
          {children.loading ? (
            <LoadingState message="Loading continuations..." />
          ) : children.error ? (
            <ErrorState
              title="Continuations could not be loaded"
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
              title={current?.isEnding ? 'This path ends here' : 'No continuations here yet'}
              description={
                reason
                  ? 'Return to an earlier part to choose another path.'
                  : 'You can be the first to imagine what happens next.'
              }
            />
          )}
        </section>
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove your part?"
        description="Its text will become a placeholder. Other writers' continuations stay readable. This cannot be undone."
        confirmLabel="Remove my part"
        cancelLabel="Keep my part"
        pending={deletePending}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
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
