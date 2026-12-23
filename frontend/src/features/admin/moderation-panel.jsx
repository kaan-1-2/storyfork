import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { adminApi } from '../../api/admin.js';
import { useApiQuery } from '../../hooks/use-api-query.js';
import { Pagination } from '../../components/pagination.jsx';
import {
  Alert,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '../../components/ui.jsx';
import { HideReasonDialog } from './hide-reason-dialog.jsx';
import { useI18n } from '../../i18n/i18n-context.js';
import { getLocale } from '../../i18n/translate.js';

const PAGE_SIZE = 12;

const TYPES = [
  { value: 'story', label: 'Stories', singular: 'Story' },
  { value: 'community-story', label: 'Openings', singular: 'Opening' },
  { value: 'community-part', label: 'Continuations', singular: 'Continuation' },
];

const VISIBILITY = [
  { value: '', label: 'All' },
  { value: 'visible', label: 'Visible' },
  { value: 'hidden', label: 'Hidden' },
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

function SearchForm({ initial, onSearch }) {
  const { t } = useI18n();
  const [value, setValue] = useState(initial);

  function handleSubmit(event) {
    event.preventDefault();
    onSearch(value.trim());
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1 space-y-2">
        <label htmlFor="moderation-search" className="block text-sm font-semibold text-ink">
          {t('Search by title')}
        </label>

        <input
          id="moderation-search"
          type="search"
          value={value}
          maxLength={120}
          onChange={(event) => setValue(event.target.value)}
          placeholder={t('The Last Train')}
          className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-ink outline-none transition focus:border-plum focus:ring-2 focus:ring-plum/20"
        />
      </div>

      <Button type="submit" variant="secondary">
        {t('Search')}
      </Button>

      {initial && (
        <Button
          variant="secondary"
          onClick={() => {
            setValue('');
            onSearch('');
          }}
        >
          {t('Clear')}
        </Button>
      )}
    </form>
  );
}

function ModerationRow({ item, typeLabel, disabled, onHide, onUnhide }) {
  const { t, tc } = useI18n();
  const hidden = item.status === 'hidden';
  const hiddenDate = formatDate(item.hiddenAt);

  return (
    <li className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={item.status} />

            <span className="text-xs font-semibold uppercase tracking-wider text-plum">
              {t(typeLabel)}
            </span>
          </div>

          <h3 className="mt-2 break-words font-serif text-xl text-ink">{tc(item.title)}</h3>

          <p className="mt-1 break-words text-sm text-muted">
            {t('By {author}', { author: item.author?.displayName || t('Unknown author') })}
            {item.communityStory && (
              <>
                {' '}
                <span aria-hidden="true">{'\u00b7'}</span> {t('in')}{' '}
                <span className="font-medium text-ink">{tc(item.communityStory.title)}</span>
              </>
            )}
          </p>

          {hidden && (
            <p className="mt-2 break-words text-sm text-danger">
              {hiddenDate ? `${t('Hidden {date}.', { date: hiddenDate })} ` : ''}
              {t('Reason: {reason}', { reason: item.reason })}
            </p>
          )}
        </div>

        {hidden ? (
          <Button
            variant="secondary"
            disabled={disabled}
            onClick={() => onUnhide(item)}
            aria-label={`${t('Unhide')}: ${tc(item.title)}`}
          >
            {t('Unhide')}
          </Button>
        ) : (
          <Button
            variant="danger"
            disabled={disabled}
            onClick={() => onHide(item)}
            aria-label={`${t('Hide')}: ${tc(item.title)}`}
          >
            {t('Hide')}
          </Button>
        )}
      </div>
    </li>
  );
}

export function ModerationPanel() {
  const { t, tc, locale } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();

  const [hideTarget, setHideTarget] = useState(null);
  const [pending, setPending] = useState(false);
  const [dialogError, setDialogError] = useState('');
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const busy = useRef(false);

  const rawType = searchParams.get('type');
  const type = TYPES.some((item) => item.value === rawType) ? rawType : 'story';
  const rawVisibility = searchParams.get('visibility') || '';
  const visibility = ['visible', 'hidden'].includes(rawVisibility) ? rawVisibility : '';
  const q = (searchParams.get('q') || '').trim().slice(0, 120);
  const page = readPage(searchParams.get('page'));

  const typeInfo = TYPES.find((item) => item.value === type);

  const loadItems = useCallback(
    (signal) =>
      adminApi.listModeration(
        {
          resourceType: type,
          hidden: visibility === 'hidden' ? 'true' : visibility === 'visible' ? 'false' : '',
          q,
          page,
          pageSize: PAGE_SIZE,
        },
        { signal },
      ),
    [type, visibility, q, page],
  );

  const itemsQuery = useApiQuery(loadItems);

  const items = itemsQuery.data?.data ?? [];
  const pagination = itemsQuery.data?.pagination;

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

  // Filter changes keep the tab and the other filters, and go back to the first page.
  function updateFilters(changes) {
    setSuccessMessage('');
    setActionError('');
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);

      next.set('tab', 'moderation');
      next.delete('page');

      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }

      return next;
    });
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

  function requestHide(item) {
    setSuccessMessage('');
    setActionError('');
    setDialogError('');
    setHideTarget(item);
  }

  function cancelHide() {
    if (busy.current) return;

    setHideTarget(null);
    setDialogError('');
  }

  async function confirmHide(reason) {
    if (!hideTarget || busy.current) return;

    const item = hideTarget;

    busy.current = true;
    setPending(true);
    setDialogError('');

    try {
      await adminApi.setHidden(item.resourceType, item.id, { hidden: true, reason });
      setHideTarget(null);
      setSuccessMessage(t('"{title}" is now hidden.', { title: tc(item.title) }));
      itemsQuery.retry();
    } catch (error) {
      setDialogError(error.message || 'The content could not be hidden. Try again.');
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function unhide(item) {
    if (busy.current) return;

    busy.current = true;
    setPending(true);
    setSuccessMessage('');
    setActionError('');

    try {
      await adminApi.setHidden(item.resourceType, item.id, { hidden: false });
      setSuccessMessage(t('"{title}" is visible again.', { title: tc(item.title) }));
    } catch (error) {
      setActionError(error.message || 'The content could not be unhidden. Try again.');
    } finally {
      busy.current = false;
      setPending(false);
      itemsQuery.retry();
    }
  }

  const typeName = t(typeInfo.label).toLocaleLowerCase(locale);
  const emptyTitle = q
    ? t('No {type} match "{query}"', { type: typeName, query: q })
    : visibility === 'hidden'
      ? t('No hidden {type}', { type: typeName })
      : t('No published {type}', { type: typeName });

  return (
    <section aria-labelledby="admin-moderation-title" aria-busy={itemsQuery.loading}>
      <div className="mb-6">
        <h2 id="admin-moderation-title" className="font-serif text-3xl text-ink">
          {t('Moderation')}
        </h2>

        <p className="mt-2 max-w-2xl leading-relaxed text-muted">
          {t(
            "Hide published content that breaks the rules. Hiding never deletes or rewrites an author's work, and you can unhide it at any time.",
          )}
        </p>
      </div>

      {successMessage && (
        <div className="mb-6">
          <Alert variant="success">{t(successMessage)}</Alert>
        </div>
      )}

      {actionError && (
        <div className="mb-6">
          <Alert variant="error" title={t('The action could not be completed')}>
            {t(actionError)}
          </Alert>
        </div>
      )}

      <div className="mb-6 space-y-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap gap-3" role="group" aria-label={t('Content type')}>
          {TYPES.map((item) => (
            <Button
              key={item.value}
              variant={type === item.value ? 'primary' : 'secondary'}
              aria-pressed={type === item.value}
              onClick={() => updateFilters({ type: item.value === 'story' ? '' : item.value })}
            >
              {t(item.label)}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap gap-3" role="group" aria-label={t('Visibility')}>
          {VISIBILITY.map((item) => (
            <Button
              key={item.value}
              variant={visibility === item.value ? 'primary' : 'secondary'}
              aria-pressed={visibility === item.value}
              onClick={() => updateFilters({ visibility: item.value })}
            >
              {t(item.label)}
            </Button>
          ))}
        </div>

        <SearchForm key={q} initial={q} onSearch={(value) => updateFilters({ q: value })} />
      </div>

      <p className="mb-4 text-sm text-muted" aria-live="polite">
        {!itemsQuery.loading &&
          !itemsQuery.error &&
          pagination &&
          (pagination.total === 1 ? t('1 item') : t('{count} items', { count: pagination.total }))}
      </p>

      {itemsQuery.loading ? (
        <LoadingState message={t('Loading content...')} />
      ) : itemsQuery.error ? (
        <ErrorState
          title={t('Content could not be loaded')}
          message={itemsQuery.error.message}
          onRetry={itemsQuery.retry}
        />
      ) : pagination && page > Math.max(1, pagination.totalPages) ? (
        <LoadingState message={t('Finding the available page...')} />
      ) : items.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={
            q || visibility
              ? t('Try another search or filter.')
              : t('Published content of this type will appear here.')
          }
          action={
            (q || visibility) && (
              <Button variant="secondary" onClick={() => updateFilters({ q: '', visibility: '' })}>
                {t('Show all {type}', { type: typeName })}
              </Button>
            )
          }
        />
      ) : (
        <>
          <ul className="grid gap-4">
            {items.map((item) => (
              <ModerationRow
                key={item.id}
                item={item}
                typeLabel={typeInfo.singular}
                disabled={pending}
                onHide={requestHide}
                onUnhide={unhide}
              />
            ))}
          </ul>

          {pagination && (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={changePage}
              disabled={itemsQuery.loading}
            />
          )}
        </>
      )}

      <HideReasonDialog
        item={hideTarget}
        pending={pending}
        error={dialogError}
        onConfirm={confirmHide}
        onCancel={cancelHide}
      />
    </section>
  );
}
