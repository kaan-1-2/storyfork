import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { adminApi } from '../../api/admin.js';
import { storiesApi } from '../../api/stories.js';
import { useApiQuery } from '../../hooks/use-api-query.js';
import { ConfirmDialog } from '../../components/confirm-dialog.jsx';
import { Pagination } from '../../components/pagination.jsx';
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '../../components/ui.jsx';
import { useI18n } from '../../i18n/i18n-context.js';
import { getLocale } from '../../i18n/translate.js';

const PAGE_SIZE = 12;

const STATUS_FILTERS = [
  { value: '', label: 'All openings' },
  { value: 'draft', label: 'Drafts' },
  { value: 'published', label: 'Published' },
];

function readPage(value) {
  const page = Number(value);

  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

function formatDate(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(date);
}

function OpeningCard({ opening, genres, covers, onPublish, onDelete }) {
  const { t, tc } = useI18n();
  const genre = genres.find((item) => item.key === opening.genre);
  const cover = covers.find((item) => item.key === opening.coverKey);
  const updatedDate = formatDate(opening.updatedAt);
  const draft = opening.status === 'draft';
  const continuations =
    opening.partCount === 1
      ? t('1 continuation')
      : t('{count} continuations', { count: opening.partCount });

  return (
    <Card>
      <div className="flex flex-col gap-5 sm:flex-row">
        <div className="w-full shrink-0 overflow-hidden rounded-xl bg-lilac sm:w-32">
          {cover ? (
            <img
              src={cover.url}
              alt=""
              loading="lazy"
              decoding="async"
              className="aspect-[4/5] max-h-64 w-full object-cover"
            />
          ) : (
            <div
              className="flex aspect-[4/5] max-h-64 flex-col items-center justify-center gap-2 text-plum"
              aria-hidden="true"
            >
              <img src="/logo.svg" alt="" className="h-16 w-16" />

              <span className="text-xs font-semibold uppercase tracking-widest">StoryFork</span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={opening.status} />

            {opening.hiddenAt && <StatusBadge status="hidden" />}
          </div>

          <h3 className="mt-3 break-words font-serif text-2xl text-ink sm:text-3xl">
            {tc(opening.title)}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>{genre ? t(genre.label) : opening.genre}</span>

            {!draft && (
              <>
                <span aria-hidden="true">{'\u00b7'}</span>
                <span>{continuations}</span>
              </>
            )}

            {updatedDate && (
              <>
                <span aria-hidden="true">{'\u00b7'}</span>
                <span>{t('Updated {date}', { date: updatedDate })}</span>
              </>
            )}
          </div>

          <p className="mt-4 line-clamp-3 break-words leading-relaxed text-muted">
            {tc(opening.description)}
          </p>

          {draft && (
            <p className="mt-3 text-sm text-muted">
              {t('Drafts are private. Publish this opening when it is ready for readers.')}
            </p>
          )}

          {opening.hiddenAt && (
            <p className="mt-3 break-words text-sm text-danger">
              {opening.moderationReason
                ? t('Hidden by moderation: {reason}.', { reason: opening.moderationReason })
                : t('Hidden by moderation.')}{' '}
              {t('Readers cannot see it until it is unhidden in the Moderation tab.')}
            </p>
          )}

          {opening.hasContributions && (
            <p className="mt-3 text-sm text-muted">
              {t(
                'Members have contributed, so the opening text is locked. Its details can still be edited.',
              )}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <ButtonLink
          to={`/admin/openings/${encodeURIComponent(opening.id)}`}
          aria-label={`${t('Edit')}: ${tc(opening.title)}`}
        >
          {t('Edit')}
        </ButtonLink>

        {draft && (
          <Button
            variant="secondary"
            onClick={() => onPublish(opening)}
            aria-label={`${t('Publish')}: ${tc(opening.title)}`}
          >
            {t('Publish')}
          </Button>
        )}

        <div className="sm:ml-auto">
          <Button
            variant="danger"
            onClick={() => onDelete(opening)}
            aria-label={`${t('Delete')}: ${tc(opening.title)}`}
          >
            {t('Delete')}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function OpeningsPanel() {
  const { t, tc } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();

  const [pendingAction, setPendingAction] = useState(null);
  const [actionPending, setActionPending] = useState(false);
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const actionLock = useRef(false);

  const rawStatus = searchParams.get('status') || '';
  const status = ['draft', 'published'].includes(rawStatus) ? rawStatus : '';
  const page = readPage(searchParams.get('page'));

  const loadCatalogue = useCallback((signal) => storiesApi.getCatalogue({ signal }), []);

  const loadOpenings = useCallback(
    (signal) => adminApi.listOpenings({ status, page, pageSize: PAGE_SIZE }, { signal }),
    [status, page],
  );

  const catalogueQuery = useApiQuery(loadCatalogue);
  const openingsQuery = useApiQuery(loadOpenings);

  const genres = catalogueQuery.data?.genres ?? [];
  const covers = catalogueQuery.data?.covers ?? [];
  const openings = openingsQuery.data?.data ?? [];
  const pagination = openingsQuery.data?.pagination;

  const loading = catalogueQuery.loading || openingsQuery.loading;
  const error = catalogueQuery.error || openingsQuery.error;

  useEffect(() => {
    if (!pagination) return;

    const lastPage = Math.max(1, pagination.totalPages);

    if (page > lastPage) {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);

          if (lastPage === 1) next.delete('page');
          else next.set('page', String(lastPage));

          return next;
        },
        { replace: true },
      );
    }
  }, [pagination, page, setSearchParams]);

  function changeStatus(nextStatus) {
    const next = new URLSearchParams();

    if (nextStatus) next.set('status', nextStatus);

    setSuccessMessage('');
    setSearchParams(next);
  }

  function changePage(nextPage) {
    if (!Number.isSafeInteger(nextPage) || nextPage < 1) return;

    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);

      if (nextPage === 1) next.delete('page');
      else next.set('page', String(nextPage));

      return next;
    });
  }

  function retry() {
    catalogueQuery.retry();
    openingsQuery.retry();
  }

  function requestAction(type, opening) {
    setActionError('');
    setSuccessMessage('');
    setPendingAction({ type, opening });
  }

  function cancelAction() {
    if (actionLock.current) return;

    setPendingAction(null);
    setActionError('');
  }

  async function confirmAction() {
    if (!pendingAction || actionLock.current) return;

    const { type, opening } = pendingAction;

    actionLock.current = true;
    setActionPending(true);
    setActionError('');

    try {
      if (type === 'publish') {
        await adminApi.publishOpening(opening.id);
        setSuccessMessage(
          t('"{title}" was published. Readers can now find it.', { title: tc(opening.title) }),
        );
      } else {
        await adminApi.deleteOpening(opening.id);
        setSuccessMessage(t('"{title}" was deleted.', { title: tc(opening.title) }));
      }

      setPendingAction(null);
      openingsQuery.retry();
    } catch (requestError) {
      setActionError(requestError.message || 'The action could not be completed. Try again.');
    } finally {
      actionLock.current = false;
      setActionPending(false);
    }
  }

  const publishing = pendingAction?.type === 'publish';
  const selected = pendingAction?.opening;

  return (
    <section aria-labelledby="admin-openings-title" aria-busy={loading}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="admin-openings-title" className="font-serif text-3xl text-ink">
            {t('Official openings')}
          </h2>

          <p className="mt-2 max-w-2xl leading-relaxed text-muted">
            {t(
              'Openings are the first part of a community story. Members continue them once they are published.',
            )}
          </p>
        </div>

        <ButtonLink to="/admin/openings/new">+ {t('New opening')}</ButtonLink>
      </div>

      {successMessage && (
        <div className="mb-6">
          <Alert variant="success">{t(successMessage)}</Alert>
        </div>
      )}

      <div
        className="mb-6 flex flex-wrap gap-3"
        role="group"
        aria-label={t('Filter openings by status')}
      >
        {STATUS_FILTERS.map((filter) => (
          <Button
            key={filter.value}
            variant={status === filter.value ? 'primary' : 'secondary'}
            aria-pressed={status === filter.value}
            onClick={() => changeStatus(filter.value)}
          >
            {t(filter.label)}
          </Button>
        ))}
      </div>

      <p className="mb-4 text-sm text-muted" aria-live="polite">
        {!loading &&
          !error &&
          pagination &&
          (pagination.total === 1
            ? t('1 opening')
            : t('{count} openings', { count: pagination.total }))}
      </p>

      {loading ? (
        <LoadingState message={t('Loading openings...')} />
      ) : error ? (
        <ErrorState
          title={t('Openings could not be loaded')}
          message={error.message}
          onRetry={retry}
        />
      ) : pagination && page > Math.max(1, pagination.totalPages) ? (
        <LoadingState message={t('Finding the available page...')} />
      ) : openings.length === 0 ? (
        <EmptyState
          title={
            status === 'draft'
              ? t('No drafts')
              : status === 'published'
                ? t('No published openings')
                : t('No openings yet')
          }
          description={
            status
              ? t('There are no openings with this status.')
              : t('Create the first official opening for members to continue.')
          }
          action={
            status ? (
              <Button variant="secondary" onClick={() => changeStatus('')}>
                {t('View all openings')}
              </Button>
            ) : (
              <ButtonLink to="/admin/openings/new">{t('Create an opening')}</ButtonLink>
            )
          }
        />
      ) : (
        <>
          <div className="grid gap-5">
            {openings.map((opening) => (
              <OpeningCard
                key={opening.id}
                opening={opening}
                genres={genres}
                covers={covers}
                onPublish={(item) => requestAction('publish', item)}
                onDelete={(item) => requestAction('delete', item)}
              />
            ))}
          </div>

          {pagination && (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={changePage}
              disabled={loading}
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={publishing ? t('Publish this opening?') : t('Delete this opening?')}
        description={
          selected
            ? [
                publishing
                  ? t(
                      '"{title}" will become visible to every reader, and members will be able to continue it. Publishing cannot be undone.',
                      { title: tc(selected.title) },
                    )
                  : t(
                      '"{title}" will be removed for everyone, and its continuations will no longer be readable. This action cannot be undone.',
                      { title: tc(selected.title) },
                    ),
                actionError ? t(actionError) : '',
              ]
                .filter(Boolean)
                .join(' ')
            : undefined
        }
        confirmLabel={publishing ? t('Publish opening') : t('Delete opening')}
        cancelLabel={publishing ? t('Not yet') : t('Keep opening')}
        variant={publishing ? 'primary' : 'danger'}
        pending={actionPending}
        onConfirm={confirmAction}
        onCancel={cancelAction}
      />
    </section>
  );
}
