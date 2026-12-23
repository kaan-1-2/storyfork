import { useCallback, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { personalAreaApi } from '../api/personal-area.js';
import { communityApi } from '../api/community.js';
import { useI18n } from '../i18n/i18n-context.js';
import { useAuth } from '../features/auth/auth-context.js';
import { ContributionForm } from '../features/community/contribution-form.jsx';
import { PartCard } from '../features/community/community-cards.jsx';
import { communityPath } from '../features/community/community-state.js';
import { dateLabel, readPage } from '../features/personal/personal-state.js';
import { usePageCorrection } from '../features/personal/use-page-correction.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { Pagination } from '../components/pagination.jsx';
import { ConfirmDialog } from '../components/confirm-dialog.jsx';
import {
  Alert,
  ButtonLink,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/ui.jsx';

export function ContributionsPage() {
  const { t, tc, locale } = useI18n();
  const auth = useAuth();
  const [params, setParams] = useSearchParams();
  const page = readPage(params.get('page'));
  const query = useApiQuery(
    useCallback((signal) => personalAreaApi.listContributions({ page }, { signal }), [page]),
  );
  const [draft, setDraft] = useState(null);
  const [target, setTarget] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = useRef(false);
  const listHeading = useRef(null);
  const pagination = query.data?.pagination;
  usePageCorrection(page, pagination, 'page', setParams);
  // Preserve the editor's current permissions when only its list page changes.
  const [editingState, setEditingState] = useState(null);

  function edit(part) {
    const entry = query.data.data.find((row) => row.part.id === part.id);
    setError('');
    setNotice('');
    setDraft({ part, writerId: auth.user.id });
    setEditingState(entry);
  }
  function closeDraft() {
    setDraft(null);
    setEditingState(null);
    requestAnimationFrame(() => listHeading.current?.focus());
  }
  async function refreshEditingState() {
    if (draft) {
      try {
        const path = await communityApi.getPath(draft.part.id);
        const part = path.parts.find((item) => item.id === draft.part.id);
        setEditingState({
          part,
          story: { id: path.story.id, title: path.story.title },
          openingAvailable: true,
        });
      } catch {
        setEditingState((previous) => ({ ...previous, openingAvailable: false }));
      }
    }
    query.retry();
  }
  async function remove() {
    if (!target || busy.current) return;
    const selected = target;
    setTarget(null);
    busy.current = true;
    setPending(true);
    setError('');
    setNotice('');
    try {
      await communityApi.deletePart(selected.id);
      setNotice('Your contribution was removed. Later continuations remain readable.');
    } catch (failure) {
      setError(
        `${failure.message} ${t('Removal was not confirmed. The list has been refreshed; review its current state before retrying.')}`,
      );
    } finally {
      busy.current = false;
      setPending(false);
      query.retry();
    }
  }

  const freshEntry = query.data?.data.find((row) => row.part.id === draft?.part.id) ?? editingState;
  return (
    <div className="page-width py-10 sm:py-16">
      <PageHeader
        eyebrow={t('Your shared chapters')}
        title={t('Contributions')}
        description={t(
          'Find the parts you have written, revisit their paths, and manage the text that belongs to you.',
        )}
      />
      <div ref={listHeading} tabIndex={-1} className="outline-none">
        {notice && (
          <div className="mb-5">
            <Alert variant="success">{t(notice)}</Alert>
          </div>
        )}
        {error && (
          <div className="mb-5">
            <Alert variant="error">{error}</Alert>
          </div>
        )}
        {draft && (
          <div className="mb-6">
            <ContributionForm
              storyId={draft.part.communityStoryId}
              mode="edit"
              part={draft.part}
              parentPart={null}
              writerId={draft.writerId}
              contextAvailable={Boolean(freshEntry?.openingAvailable) && !query.error}
              refreshing={pending || query.loading}
              permission={Boolean(freshEntry?.part.canEdit)}
              onRefresh={refreshEditingState}
              onClose={closeDraft}
              onSaved={(message) => {
                closeDraft();
                setNotice(message);
                query.retry();
              }}
            />
          </div>
        )}
        <section aria-label={t('Your contributions')} aria-busy={query.loading || pending}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-3xl">{t('Your parts')}</h2>
            <p role="status" className="text-sm text-muted">
              {pagination ? t('{count} contributions', { count: pagination.total }) : ''}
            </p>
          </div>
          {query.loading ? (
            <LoadingState message={t('Loading your contributions...')} />
          ) : query.error ? (
            <ErrorState
              title={t('Contributions could not be loaded')}
              message={query.error.message}
              onRetry={query.retry}
            />
          ) : page > Math.max(1, pagination?.totalPages ?? 1) ? (
            <LoadingState message={t('Finding the available page...')} />
          ) : !query.data?.data.length ? (
            <EmptyState
              title={t('Your next chapter is waiting')}
              description={t('Contribute to a shared opening and your writing will appear here.')}
              action={<ButtonLink to="/community">{t('Find a shared story')}</ButtonLink>}
            />
          ) : (
            <>
              <div className="grid gap-6 md:grid-cols-2">
                {query.data.data.map((entry) => (
                  <div key={entry.part.id} className="min-w-0 space-y-3">
                    <div className="px-1">
                      <p className="font-semibold">
                        {entry.openingAvailable ? tc(entry.story.title) : t('Unavailable opening')}
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        {entry.part.parentPartId
                          ? t('Part {depth} · Continues an earlier part', {
                              depth: entry.part.depth,
                            })
                          : t('Part 1 · Continues the opening')}{' '}
                        · {t('Updated {date}', { date: dateLabel(entry.part.updatedAt, locale) })}
                      </p>
                      {entry.openingAvailable ? (
                        <ButtonLink
                          variant="secondary"
                          className="mt-3"
                          to={communityPath(entry.story.id, entry.part.parentPartId)}
                        >
                          {t('Read parent context')}
                        </ButtonLink>
                      ) : (
                        <p className="mt-2 text-sm text-muted">
                          {t('This opening is unavailable. Its text and navigation are hidden.')}
                        </p>
                      )}
                    </div>
                    <PartCard
                      part={entry.part}
                      storyId={entry.story.id}
                      openingAvailable={entry.openingAvailable}
                      onEdit={edit}
                      onDelete={setTarget}
                      managingDisabled={
                        Boolean(draft) || pending || auth.status !== 'authenticated'
                      }
                    />
                  </div>
                ))}
              </div>
              <Pagination
                {...pagination}
                disabled={pending}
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
          )}
        </section>
      </div>
      <ConfirmDialog
        open={Boolean(target)}
        title={t('Remove your contribution?')}
        description={t(
          "Its text will be replaced with a placeholder. Later writers' continuations stay readable. This cannot be undone.",
        )}
        confirmLabel={t('Remove my part')}
        cancelLabel={t('Keep my part')}
        pending={pending}
        onConfirm={remove}
        onCancel={() => setTarget(null)}
      />
    </div>
  );
}
