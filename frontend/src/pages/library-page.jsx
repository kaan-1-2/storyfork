import { useCallback, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { personalAreaApi } from '../api/personal-area.js';
import { useI18n } from '../i18n/i18n-context.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { communityPath } from '../features/community/community-state.js';
import {
  dateLabel,
  librarySections,
  readLibraryLocation,
} from '../features/personal/personal-state.js';
import { usePageCorrection } from '../features/personal/use-page-correction.js';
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

const labels = {
  favorites: 'Favorites',
  progress: 'Reading progress',
  bookmarks: 'Community bookmarks',
};

export function LibraryPage() {
  const { t, tc, locale } = useI18n();
  const [params, setParams] = useSearchParams();
  const { section, page, pageKey } = readLibraryLocation(params);
  const query = useApiQuery(
    useCallback(
      (signal) => personalAreaApi.listLibrary(section, { page }, { signal }),
      [section, page],
    ),
  );
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = useRef(false);
  const pagination = query.data?.pagination;
  usePageCorrection(page, pagination, pageKey, setParams);

  async function remove(id) {
    if (busy.current) return;
    busy.current = true;
    setPending(id);
    setError('');
    setNotice('');
    try {
      if (section === 'favorites') await personalAreaApi.removeFavorite(id);
      else await personalAreaApi.removeBookmark(id);
      setNotice(section === 'favorites' ? 'Favorite removed.' : 'Bookmark removed.');
      query.retry();
    } catch (failure) {
      setError(
        `${failure.message} ${t('Removal was not confirmed. Refresh the list before retrying.')}`,
      );
    } finally {
      busy.current = false;
      setPending(null);
    }
  }

  return (
    <div className="page-width py-10 sm:py-16">
      <PageHeader
        eyebrow={t('Your bookshelf')}
        title={t('Library')}
        description={t(
          'Keep favorites, return to your latest reading journey, and pick up a shared story where you saved it.',
        )}
      />
      <nav aria-label={t('Library sections')} className="mb-8 flex flex-wrap gap-3">
        {librarySections.map((key) => {
          const next = new URLSearchParams(params);
          next.set('section', key);
          return (
            <Link
              key={key}
              to={`?${next}`}
              aria-current={section === key ? 'page' : undefined}
              className={`button ${section === key ? 'button-primary' : 'button-secondary'}`}
            >
              {t(labels[key])}
            </Link>
          );
        })}
      </nav>
      {notice && (
        <div className="mb-5">
          <Alert variant="success">{t(notice)}</Alert>
        </div>
      )}
      {error && (
        <div className="mb-5">
          <Alert variant="error">{error}</Alert>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => {
              setError('');
              query.retry();
            }}
          >
            {t('Refresh library')}
          </Button>
        </div>
      )}
      <section aria-label={t(labels[section])} aria-busy={query.loading || Boolean(pending)}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-3xl">{t(labels[section])}</h2>
          <p role="status" className="text-sm text-muted">
            {pagination && !query.loading
              ? pagination.total === 1
                ? t('1 saved item')
                : t('{count} saved items', { count: pagination.total })
              : ''}
          </p>
        </div>
        {query.loading ? (
          <LoadingState message={t('Loading your library...')} />
        ) : query.error ? (
          <ErrorState
            title={t('Your library could not be loaded')}
            message={query.error.message}
            onRetry={query.retry}
          />
        ) : page > Math.max(1, pagination?.totalPages ?? 1) ? (
          <LoadingState message={t('Finding the available page...')} />
        ) : !query.data?.data.length ? (
          <EmptyState
            title={t('Nothing here yet')}
            description={
              section === 'favorites'
                ? t('Save a branching story from its details page.')
                : section === 'progress'
                  ? t('Start a branching story to keep your latest journey here.')
                  : t('Save a position from a shared opening or continuation.')
            }
            action={
              <ButtonLink to={section === 'bookmarks' ? '/community' : '/stories'}>
                {section === 'bookmarks'
                  ? t('Explore shared stories')
                  : t('Explore branching stories')}
              </ButtonLink>
            }
          />
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2">
              {query.data.data.map((entry) => {
                const story = section === 'favorites' ? entry : entry.story;
                return (
                  <Card key={story.id}>
                    <p className="eyebrow">
                      {section === 'bookmarks' ? t('Shared story') : t('Branching story')}
                    </p>
                    <h3 className="mt-3 break-words font-serif text-2xl">{tc(story.title)}</h3>
                    <p className="mt-2 text-sm text-muted">
                      {t('By {author}', { author: story.author.displayName })}
                    </p>
                    <p className="mt-4 line-clamp-3 whitespace-pre-wrap leading-relaxed text-muted">
                      {tc(story.description)}
                    </p>
                    {section === 'progress' ? (
                      <p className="mt-4 text-sm text-muted">
                        {entry.status === 'completed' ? t('Completed journey') : t('In progress')} ·{' '}
                        {t('Choices made: {count}', { count: entry.step })} ·{' '}
                        {t('Updated {date}', { date: dateLabel(entry.updatedAt, locale) })}
                      </p>
                    ) : (
                      <p className="mt-4 text-sm text-muted">
                        {t('Saved {date}', {
                          date: dateLabel(entry.favoritedAt ?? entry.updatedAt, locale),
                        })}
                      </p>
                    )}
                    {section === 'bookmarks' && (
                      <p className="mt-3 text-sm text-muted">
                        {entry.partUnavailable
                          ? t(
                              'The saved part is now unavailable. Its preserved path and later continuations can still be read.',
                            )
                          : entry.partId
                            ? t('A continuation position is saved.')
                            : t('The opening is saved.')}
                      </p>
                    )}
                    <div className="mt-5 flex flex-wrap gap-3">
                      <ButtonLink
                        to={
                          section === 'progress'
                            ? `/read/${encodeURIComponent(entry.playthroughId)}`
                            : section === 'bookmarks'
                              ? communityPath(story.id, entry.partId)
                              : `/stories/${encodeURIComponent(story.id)}`
                        }
                      >
                        {section === 'progress'
                          ? entry.status === 'completed'
                            ? t('View ending')
                            : t('Resume reading')
                          : section === 'bookmarks'
                            ? entry.partUnavailable
                              ? t('Open preserved path')
                              : t('Open saved position')
                            : t('View story')}
                      </ButtonLink>
                      {section !== 'progress' && (
                        <Button
                          variant="secondary"
                          disabled={Boolean(pending)}
                          onClick={() => remove(story.id)}
                          aria-label={`${section === 'favorites' ? t('Remove favorite') : t('Remove bookmark')}: ${tc(story.title)}`}
                        >
                          {pending === story.id
                            ? t('Removing...')
                            : section === 'favorites'
                              ? t('Remove favorite')
                              : t('Remove bookmark')}
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
            <Pagination
              {...pagination}
              disabled={Boolean(pending)}
              onPageChange={(nextPage) =>
                setParams((previous) => {
                  const next = new URLSearchParams(previous);
                  if (nextPage === 1) next.delete(pageKey);
                  else next.set(pageKey, String(nextPage));
                  return next;
                })
              }
            />
          </>
        )}
      </section>
    </div>
  );
}
