import { useCallback, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { personalAreaApi } from '../api/personal-area.js';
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
      setError(`${failure.message} Removal was not confirmed. Refresh the list before retrying.`);
    } finally {
      busy.current = false;
      setPending(null);
    }
  }

  return (
    <div className="page-width py-10 sm:py-16">
      <PageHeader
        eyebrow="Your bookshelf"
        title="Library"
        description="Keep favorites, return to your latest reading journey, and pick up a shared story where you saved it."
      />
      <nav aria-label="Library sections" className="mb-8 flex flex-wrap gap-3">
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
              {labels[key]}
            </Link>
          );
        })}
      </nav>
      {notice && (
        <div className="mb-5">
          <Alert variant="success">{notice}</Alert>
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
            Refresh library
          </Button>
        </div>
      )}
      <section aria-label={labels[section]} aria-busy={query.loading || Boolean(pending)}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-3xl">{labels[section]}</h2>
          <p role="status" className="text-sm text-muted">
            {pagination && !query.loading
              ? `${pagination.total} saved ${pagination.total === 1 ? 'item' : 'items'}`
              : ''}
          </p>
        </div>
        {query.loading ? (
          <LoadingState message="Loading your library..." />
        ) : query.error ? (
          <ErrorState
            title="Your library could not be loaded"
            message={query.error.message}
            onRetry={query.retry}
          />
        ) : page > Math.max(1, pagination?.totalPages ?? 1) ? (
          <LoadingState message="Finding the available page..." />
        ) : !query.data?.data.length ? (
          <EmptyState
            title="Nothing here yet"
            description={
              section === 'favorites'
                ? 'Save a branching story from its details page.'
                : section === 'progress'
                  ? 'Start a branching story to keep your latest journey here.'
                  : 'Save a position from a shared opening or continuation.'
            }
            action={
              <ButtonLink to={section === 'bookmarks' ? '/community' : '/stories'}>
                {section === 'bookmarks' ? 'Explore shared stories' : 'Explore branching stories'}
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
                      {section === 'bookmarks' ? 'Shared story' : 'Branching story'}
                    </p>
                    <h3 className="mt-3 break-words font-serif text-2xl">{story.title}</h3>
                    <p className="mt-2 text-sm text-muted">By {story.author.displayName}</p>
                    <p className="mt-4 line-clamp-3 whitespace-pre-wrap leading-relaxed text-muted">
                      {story.description}
                    </p>
                    {section === 'progress' ? (
                      <p className="mt-4 text-sm text-muted">
                        {entry.status === 'completed' ? 'Completed journey' : 'In progress'} ·{' '}
                        {entry.step} choices made · Updated {dateLabel(entry.updatedAt)}
                      </p>
                    ) : (
                      <p className="mt-4 text-sm text-muted">
                        Saved {dateLabel(entry.favoritedAt ?? entry.updatedAt)}
                      </p>
                    )}
                    {section === 'bookmarks' && (
                      <p className="mt-3 text-sm text-muted">
                        {entry.partUnavailable
                          ? 'The saved part is now unavailable. Its preserved path and later continuations can still be read.'
                          : entry.partId
                            ? 'A continuation position is saved.'
                            : 'The opening is saved.'}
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
                            ? 'View ending'
                            : 'Resume reading'
                          : section === 'bookmarks'
                            ? entry.partUnavailable
                              ? 'Open preserved path'
                              : 'Open saved position'
                            : 'View story'}
                      </ButtonLink>
                      {section !== 'progress' && (
                        <Button
                          variant="secondary"
                          disabled={Boolean(pending)}
                          onClick={() => remove(story.id)}
                          aria-label={`Remove ${section === 'favorites' ? 'favorite' : 'bookmark'}: ${story.title}`}
                        >
                          {pending === story.id
                            ? 'Removing...'
                            : section === 'favorites'
                              ? 'Remove favorite'
                              : 'Remove bookmark'}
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
