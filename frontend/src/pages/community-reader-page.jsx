import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { communityApi } from '../api/community.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { useUnsavedChanges } from '../hooks/use-unsaved-changes.js';
import { useAuth } from '../features/auth/auth-context.js';
import { ContinuationForm } from '../features/community/continuation-form.jsx';
import { BookmarkButton } from '../features/library/bookmark-button.jsx';
import { ConfirmDialog } from '../components/confirm-dialog.jsx';
import { Pagination } from '../components/pagination.jsx';
import {
  Alert,
  Button,
  ButtonLink,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/ui.jsx';
import { CinematicScene } from '../components/scenes/cinematic-scene.jsx';
import { pickScene, SCENE_META } from '../components/scenes/scene-picker.js';
import { useI18n } from '../i18n/i18n-context.js';

const CHILD_PAGE_SIZE = 6;
const EMPTY_FORM = { title: '', body: '', isEnding: false };

function readPage(value) {
  const page = Number(value);

  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

function partPath(storyId, partId) {
  return partId
    ? `/community/${encodeURIComponent(storyId)}/parts/${encodeURIComponent(partId)}`
    : `/community/${encodeURIComponent(storyId)}`;
}

function Placeholder({ status }) {
  const { t } = useI18n();

  return (
    <p className="rounded-xl bg-lilac px-4 py-3 text-sm italic text-muted">
      {status === 'deleted'
        ? t('The author removed this part. The paths that continue from it are still open.')
        : t('This part is hidden by a moderator. The paths that continue from it are still open.')}
    </p>
  );
}

function StorySegment({ index, title, author, body, status, current, to }) {
  const { t } = useI18n();
  const readable = status === 'published';

  return (
    <section
      className={`story-segment fade-up relative pl-8 ${current ? 'is-current' : ''}`}
      aria-current={current ? 'step' : undefined}
    >
      <span className="story-dot" aria-hidden="true" />
      <p className="eyebrow">
        {index === 0 ? t('The opening') : t('Step {step}', { step: index })}
        {author && (
          <span className="ml-2 normal-case tracking-normal">
            · {t('written by {author}', { author })}
          </span>
        )}
      </p>
      {index > 0 && (
        <h2 className="mt-2 font-serif text-xl font-semibold text-plum">
          {to && !current ? (
            <Link to={to} className="hover:underline">
              {readable ? title : t('Removed part')}
            </Link>
          ) : readable ? (
            title
          ) : (
            t('Removed part')
          )}
        </h2>
      )}
      <div className="mt-3">
        {readable ? (
          <p className="story-prose whitespace-pre-wrap break-words">{body}</p>
        ) : (
          <Placeholder status={status} />
        )}
      </div>
    </section>
  );
}

function ChoiceCard({ part, storyId, onNavigate }) {
  const { t, tc } = useI18n();
  const readable = part.status === 'published';
  const branches = part.availableChildCount;

  return (
    <li>
      <Link
        to={partPath(storyId, part.id)}
        onClick={onNavigate}
        className="choice-card group flex min-h-16 w-full items-center justify-between gap-4 rounded-2xl border border-line bg-paper px-5 py-4 text-left transition"
      >
        <span className="min-w-0">
          <span className="block break-words font-semibold text-plum">
            {readable ? tc(part.title) : t('A removed continuation')}
          </span>
          <span className="mt-1 block text-xs text-muted">
            {t('by {author}', { author: part.author.displayName })}
            {part.isEnding
              ? ` · ${t('an ending')}`
              : ` · ${branches === 1 ? t('1 path continues') : t('{count} paths continue', { count: branches })}`}
          </span>
        </span>
        <span aria-hidden="true" className="text-xl text-plum transition group-hover:translate-x-1">
          {'\u2192'}
        </span>
      </Link>
    </li>
  );
}

export function CommunityReaderPage() {
  const { storyId, partId = null } = useParams();

  // Remounting per position resets the editors, notices, and request IDs.
  return <CommunityReader key={`${storyId}:${partId}`} storyId={storyId} partId={partId} />;
}

function CommunityReader({ storyId, partId }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { t, tc } = useI18n();
  const childPage = readPage(searchParams.get('alt'));

  const loadOpening = useCallback(
    (signal) => communityApi.getOpening(storyId, { signal }),
    [storyId],
  );
  const loadPath = useCallback(
    (signal) => (partId ? communityApi.getPath(partId, { signal }) : Promise.resolve(null)),
    [partId],
  );
  const loadChildren = useCallback(
    (signal) =>
      communityApi.listParts(
        storyId,
        { parentPartId: partId, page: childPage, pageSize: CHILD_PAGE_SIZE },
        { signal },
      ),
    [storyId, partId, childPage],
  );

  const openingQuery = useApiQuery(loadOpening);
  const pathQuery = useApiQuery(loadPath);
  const childrenQuery = useApiQuery(loadChildren);

  const [writing, setWriting] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [published, setPublished] = useState(false);
  const requestRef = useRef(null);
  const headingRef = useRef(null);

  const dirty =
    (writing && (form.title.trim() !== '' || form.body.trim() !== '')) ||
    (editing && Boolean(editForm.body));
  const unsaved = useUnsavedChanges(dirty, pending);
  const { blocked, proceed } = unsaved;

  // After a successful publish, the guard may still see the old form; let it through.
  useEffect(() => {
    if (blocked && published) proceed?.();
  }, [blocked, published, proceed]);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const opening = openingQuery.data;
  const path = pathQuery.data;
  const loading = openingQuery.loading || pathQuery.loading;
  const error = openingQuery.error || pathQuery.error;

  if (loading) return <LoadingState message={t('Opening the story...')} />;

  if (error?.status === 404 || (path && path.story?.id !== storyId)) {
    return (
      <div className="page-width py-16">
        <EmptyState
          title={t('This story is not available')}
          description={t('It may have been removed, or the link may be incomplete.')}
          action={<ButtonLink to="/community">{t('Browse community stories')}</ButtonLink>}
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-width py-16">
        <ErrorState
          title={t('The story could not be loaded')}
          message={error.message}
          onRetry={() => {
            openingQuery.retry();
            pathQuery.retry();
            childrenQuery.retry();
          }}
        />
      </div>
    );
  }

  const parts = path?.parts ?? [];
  const current = parts.at(-1) ?? null;
  const depth = current ? current.depth : 0;
  const currentReadable = !current || current.status === 'published';
  const isEnding = Boolean(current?.isEnding);
  const canContinue = current ? current.canContinue : true;
  const children = childrenQuery.data?.data ?? [];
  const childPagination = childrenQuery.data?.pagination;
  const returnTo = `${location.pathname}${location.search}`;

  function changeChildPage(page) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);

      if (page === 1) next.delete('alt');
      else next.set('alt', String(page));

      return next;
    });
  }

  function updateForm(values) {
    // Changing the text after a failure is a new submission, so it gets a new request ID.
    requestRef.current = null;
    setForm(values);
  }

  async function submitContinuation() {
    if (pending) return;

    setPending(true);
    setFormError('');

    requestRef.current ??= crypto.randomUUID();

    try {
      const created = await communityApi.createPart(storyId, {
        parentPartId: partId,
        title: form.title.trim(),
        body: form.body.trim(),
        isEnding: depth + 1 >= 20 ? true : form.isEnding,
        clientRequestId: requestRef.current,
      });

      requestRef.current = null;
      setWriting(false);
      setForm(EMPTY_FORM);
      setPublished(true);
      navigate(partPath(storyId, created.id), { state: { justPublished: true } });
    } catch (requestError) {
      if (requestError.status === 401) {
        setFormError('Your session ended. Sign in again; your text is still here.');
      } else if (requestError.status === 404) {
        setFormError('This part is no longer available, so it cannot be continued.');
        childrenQuery.retry();
        pathQuery.retry();
      } else {
        setFormError(
          requestError.message ||
            'Your continuation was not published. Your text is safe; try again.',
        );
      }
    } finally {
      setPending(false);
    }
  }

  async function submitEdit() {
    if (pending || !current) return;

    setPending(true);
    setFormError('');

    try {
      await communityApi.updatePart(current.id, {
        title: editForm.title.trim(),
        body: editForm.body.trim(),
        isEnding: editForm.isEnding,
      });
      setEditing(false);
      setEditForm(EMPTY_FORM);
      setNotice('Your changes are saved.');
      pathQuery.retry();
    } catch (requestError) {
      if (requestError.status === 409) {
        setFormError(
          'Someone has already continued your part, so it can no longer be edited. Your text is kept below so you can copy it.',
        );
        pathQuery.retry();
      } else {
        setFormError(requestError.message || 'Your changes were not saved. Try again.');
      }
    } finally {
      setPending(false);
    }
  }

  async function confirmDelete() {
    if (!current) return;

    setPending(true);

    try {
      await communityApi.deletePart(current.id);
      setDeleteOpen(false);
      setNotice('Your part was removed. Later paths stay readable.');
      pathQuery.retry();
      childrenQuery.retry();
    } catch (requestError) {
      setFormError(requestError.message || 'The part could not be removed. Try again.');
      setDeleteOpen(false);
    } finally {
      setPending(false);
    }
  }

  const justPublished = location.state?.justPublished;
  const sceneSource = current && currentReadable ? current : null;
  const scene = sceneSource
    ? pickScene({
        title: sceneSource.title,
        body: sceneSource.body,
        isEnding: sceneSource.isEnding,
      })
    : pickScene({ title: opening.title, body: opening.openingBody, genre: opening.genre });
  const writeContext = current
    ? t('You are continuing "{title}".', {
        title: currentReadable ? tc(current.title) : t('a removed part'),
      })
    : t('You are continuing the opening of "{title}".', { title: tc(opening.title) });

  return (
    <div className={`reading-room mood-${SCENE_META[scene].mood}`}>
      <div className="page-width py-10 sm:py-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/community" className="text-link">
            {'\u2190'} {t('All community stories')}
          </Link>
          <BookmarkButton storyId={storyId} partId={partId} />
        </div>

        <header className="mt-6 fade-up">
          <figure key={scene} className="scene scene-live">
            <CinematicScene scene={scene} tension={0.4} />
            <figcaption className="scene-caption">
              <p className="eyebrow">
                {t('Community story · {step} of up to 21 steps', { step: parts.length + 1 })}
              </p>
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="mt-3 max-w-3xl break-words font-serif text-4xl font-bold leading-tight text-white sm:text-5xl"
              >
                {tc(opening.title)}
              </h1>
            </figcaption>
          </figure>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-muted">
            {tc(opening.description)}
          </p>
          {opening.sourceStory && (
            <p className="mt-4 rounded-xl border border-amber/40 bg-amber/10 px-4 py-3 text-sm text-ink">
              {t('This story continues the ending "{ending}" of', {
                ending: tc(opening.sourceStory.endingTitle),
              })}{' '}
              <Link
                className="font-semibold text-plum underline"
                to={`/stories/${encodeURIComponent(opening.sourceStory.id)}`}
              >
                {tc(opening.sourceStory.title)}
              </Link>
              .
            </p>
          )}
        </header>

        {justPublished && (
          <div className="mt-6">
            <Alert variant="success" title={t('Your continuation is live')}>
              {t('The next reader who reaches this point will see your choice.')}
            </Alert>
          </div>
        )}
        {notice && (
          <div className="mt-6" role="status">
            <Alert variant="success">{t(notice)}</Alert>
          </div>
        )}

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article className="min-w-0 rounded-3xl border border-line bg-surface p-6 shadow-sm sm:p-10">
            <div className="story-path space-y-10">
              <StorySegment
                index={0}
                author={opening.author.displayName}
                body={tc(opening.openingBody)}
                status="published"
                current={!current}
                to={partPath(storyId, null)}
              />
              {parts.map((part, index) => (
                <StorySegment
                  key={part.id}
                  index={index + 1}
                  title={tc(part.title)}
                  author={part.author.displayName}
                  body={tc(part.body)}
                  status={part.status}
                  current={index === parts.length - 1}
                  to={partPath(storyId, part.id)}
                />
              ))}
            </div>

            {current && (current.canEdit || current.canDelete) && !editing && (
              <div className="mt-8 flex flex-wrap gap-3 border-t border-line pt-6">
                <p className="w-full text-sm text-muted">{t('This part is yours.')}</p>
                {current.canEdit && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setEditForm({
                        title: current.title,
                        body: current.body,
                        isEnding: current.isEnding,
                      });
                      setFormError('');
                      setEditing(true);
                    }}
                  >
                    {t('Edit my part')}
                  </Button>
                )}
                {current.canDelete && (
                  <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                    {t('Remove my part')}
                  </Button>
                )}
              </div>
            )}

            {editing && (
              <div className="mt-8 border-t border-line pt-6">
                <ContinuationForm
                  heading={t('Edit your part')}
                  values={editForm}
                  onChange={setEditForm}
                  onSubmit={submitEdit}
                  onCancel={() => setEditing(false)}
                  pending={pending}
                  error={formError}
                  depth={depth}
                  submitLabel={t('Save changes')}
                />
              </div>
            )}

            <section className="mt-10 border-t border-line pt-8" aria-labelledby="next-heading">
              {isEnding ? (
                <div className="rounded-2xl bg-lilac p-6 text-center fade-up">
                  <p className="eyebrow">{t('This path ends here')}</p>
                  <h2 id="next-heading" className="mt-3 font-serif text-3xl font-bold text-plum">
                    {t('The End')}
                  </h2>
                  <p className="mt-3 text-muted">
                    {t('Go back to any earlier step and choose, or write, a different way.')}
                  </p>
                </div>
              ) : (
                <>
                  <h2 id="next-heading" className="font-serif text-3xl text-ink">
                    {t('What happens next?')}
                  </h2>
                  <p className="mt-2 text-sm text-muted">
                    {t(
                      'Each choice below was written by another reader. Pick one, or write your own.',
                    )}
                  </p>

                  {childrenQuery.loading ? (
                    <LoadingState message={t('Finding the paths...')} />
                  ) : childrenQuery.error ? (
                    <ErrorState
                      title={t('The choices could not be loaded')}
                      message={childrenQuery.error.message}
                      onRetry={childrenQuery.retry}
                    />
                  ) : children.length === 0 ? (
                    <p className="mt-6 rounded-2xl border border-dashed border-line p-6 text-center text-muted">
                      {t('Nobody has continued from here yet. You could be the first.')}
                    </p>
                  ) : (
                    <ul className="mt-6 space-y-3">
                      {children.map((child) => (
                        <ChoiceCard key={child.id} part={child} storyId={storyId} />
                      ))}
                    </ul>
                  )}

                  {childPagination && (
                    <Pagination
                      page={childPagination.page}
                      totalPages={childPagination.totalPages}
                      total={childPagination.total}
                      onPageChange={changeChildPage}
                    />
                  )}

                  <div className="mt-8">
                    {!canContinue || !currentReadable ? (
                      <p className="text-sm text-muted">
                        {t(
                          'This part cannot receive new continuations, but its existing paths stay open.',
                        )}
                      </p>
                    ) : !user ? (
                      <div className="rounded-2xl border border-line bg-paper p-5">
                        <p className="font-semibold text-ink">
                          {t('Want to write what happens next?')}
                        </p>
                        <p className="mt-1 text-sm text-muted">
                          {t('Reading is open to everyone. Sign in to add your own choice.')}
                        </p>
                        <ButtonLink
                          className="mt-4"
                          to={`/login?returnTo=${encodeURIComponent(returnTo)}`}
                        >
                          {t('Sign in to continue')}
                        </ButtonLink>
                      </div>
                    ) : writing ? (
                      <ContinuationForm
                        heading={t('Write what happens next')}
                        context={writeContext}
                        values={form}
                        onChange={updateForm}
                        onSubmit={submitContinuation}
                        onCancel={() => setWriting(false)}
                        pending={pending}
                        error={formError}
                        depth={depth + 1}
                        submitLabel={t('Publish my continuation')}
                      />
                    ) : (
                      <Button onClick={() => setWriting(true)}>
                        {'\u270E'} {t('Write your own continuation')}
                      </Button>
                    )}
                  </div>
                </>
              )}
            </section>
          </article>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-line bg-surface p-6 shadow-sm">
              <p className="eyebrow">{t('How it works')}</p>
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-muted">
                <li>{t('1. Read the opening and the path so far.')}</li>
                <li>{t('2. Pick a choice another reader left, or write your own.')}</li>
                <li>{t('3. Your part becomes a choice for the next reader.')}</li>
              </ol>
            </div>
            {parts.length > 0 && (
              <nav
                aria-label={t('Your path')}
                className="rounded-3xl border border-line bg-surface p-6 shadow-sm"
              >
                <p className="eyebrow">{t('Your path')}</p>
                <ol className="mt-4 space-y-2 text-sm">
                  <li>
                    <Link className="text-plum hover:underline" to={partPath(storyId, null)}>
                      {t('Opening')}
                    </Link>
                  </li>
                  {parts.map((part, index) => (
                    <li key={part.id} className="break-words">
                      {index === parts.length - 1 ? (
                        <span className="font-semibold text-ink" aria-current="page">
                          {index + 1}.{' '}
                          {part.status === 'published' ? tc(part.title) : t('Removed part')}
                        </span>
                      ) : (
                        <Link className="text-plum hover:underline" to={partPath(storyId, part.id)}>
                          {index + 1}.{' '}
                          {part.status === 'published' ? tc(part.title) : t('Removed part')}
                        </Link>
                      )}
                    </li>
                  ))}
                </ol>
              </nav>
            )}
          </aside>
        </div>

        <ConfirmDialog
          open={deleteOpen}
          title={t('Remove your part?')}
          description={t('Your text disappears for everyone. Later continuations stay readable.')}
          confirmLabel={t('Remove part')}
          pending={pending}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteOpen(false)}
        />

        <ConfirmDialog
          open={blocked && !published}
          title={t('Leave without publishing?')}
          description={t('Your unpublished continuation will be lost.')}
          confirmLabel={t('Discard and leave')}
          onConfirm={() => proceed?.()}
          onCancel={() => unsaved.reset?.()}
        />
      </div>
    </div>
  );
}
