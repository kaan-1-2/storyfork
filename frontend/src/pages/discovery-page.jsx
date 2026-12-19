import { useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

import { storiesApi } from '../api/stories.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { StoryCard } from '../components/story-card.jsx';
import { Pagination } from '../components/pagination.jsx';

import { Button, PageHeader, LoadingState, EmptyState, ErrorState } from '../components/ui.jsx';

import { TextField, SelectField } from '../components/forms.jsx';

const PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'title', label: 'Title (A-Z)' },
];

const GENRE_KEYS = ['fantasy', 'mystery', 'science-fiction', 'adventure', 'slice-of-life'];

function readPage(value) {
  const page = Number(value);

  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

export function DiscoveryPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const query = (searchParams.get('q') || '').trim().slice(0, 120);

  const rawGenre = searchParams.get('genre') || '';

  const genre = GENRE_KEYS.includes(rawGenre) ? rawGenre : '';

  const sort = searchParams.get('sort') === 'title' ? 'title' : 'newest';

  const page = readPage(searchParams.get('page'));

  const loadCatalogue = useCallback((signal) => storiesApi.getCatalogue({ signal }), []);

  const loadStories = useCallback(
    (signal) =>
      storiesApi.listStories(
        {
          q: query,
          genre,
          sort,
          page,
          pageSize: PAGE_SIZE,
        },
        { signal },
      ),
    [query, genre, sort, page],
  );

  const catalogueQuery = useApiQuery(loadCatalogue);
  const storiesQuery = useApiQuery(loadStories);

  const genres = catalogueQuery.data?.genres ?? [];
  const covers = catalogueQuery.data?.covers ?? [];

  const stories = storiesQuery.data?.data ?? [];
  const pagination = storiesQuery.data?.pagination;

  const loading = catalogueQuery.loading || storiesQuery.loading;

  const error = catalogueQuery.error || storiesQuery.error;

  const genreOptions = [
    { value: '', label: 'All genres' },
    ...genres.map((item) => ({
      value: item.key,
      label: item.label,
    })),
  ];

  const hasFilters = Boolean(query) || Boolean(genre) || sort !== 'newest';

  useEffect(() => {
    if (!pagination) {
      return;
    }

    const lastPage = Math.max(1, pagination.totalPages);

    if (page > lastPage) {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);

          if (lastPage === 1) {
            next.delete('page');
          } else {
            next.set('page', String(lastPage));
          }

          return next;
        },
        { replace: true },
      );
    }
  }, [pagination, page, setSearchParams]);

  function applyFilters(event) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    const next = new URLSearchParams();

    const nextQuery = String(formData.get('q') || '').trim();

    const nextGenre = String(formData.get('genre') || '');

    const nextSort = String(formData.get('sort') || 'newest');

    if (nextQuery) {
      next.set('q', nextQuery.slice(0, 120));
    }

    if (GENRE_KEYS.includes(nextGenre)) {
      next.set('genre', nextGenre);
    }

    if (nextSort === 'title') {
      next.set('sort', 'title');
    }

    setSearchParams(next);
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams());
  }

  function changePage(nextPage) {
    if (!Number.isSafeInteger(nextPage) || nextPage < 1) {
      return;
    }

    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);

      if (nextPage === 1) {
        next.delete('page');
      } else {
        next.set('page', String(nextPage));
      }

      return next;
    });
  }

  function retryDiscovery() {
    catalogueQuery.retry();
    storiesQuery.retry();
  }

  return (
    <div className="page-width py-12 sm:py-16">
      <PageHeader
        eyebrow="Find your next adventure"
        title="Discover branching stories"
        description="Every story is a new world. Where will your choices take you?"
      />

      {/* Search and filters */}

      <section
        className="mt-8 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7"
        aria-labelledby="discovery-filters-title"
      >
        <h2 id="discovery-filters-title" className="font-serif text-2xl text-ink">
          Find a story
        </h2>

        <form key={JSON.stringify([query, genre, sort])} onSubmit={applyFilters} className="mt-5">
          <div className="grid gap-5 md:grid-cols-[2fr_1fr_1fr]">
            <TextField
              label="Search by title"
              name="q"
              type="search"
              placeholder="Search stories..."
              defaultValue={query}
              maxLength={120}
            />

            <SelectField
              label="Genre"
              name="genre"
              defaultValue={genre}
              options={genreOptions}
              disabled={catalogueQuery.loading}
            />

            <SelectField label="Sort by" name="sort" defaultValue={sort} options={SORT_OPTIONS} />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button type="submit">Apply filters</Button>

            <Button
              variant="secondary"
              onClick={(event) => {
                event.currentTarget.form?.reset();
                clearFilters();
              }}
            >
              Clear filters
            </Button>
          </div>
        </form>
      </section>

      {/* Results */}

      <section className="mt-10" aria-labelledby="discovery-results-title" aria-busy={loading}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 id="discovery-results-title" className="font-serif text-3xl text-ink">
            {hasFilters ? 'Search results' : 'All stories'}
          </h2>

          <p className="text-sm text-muted" aria-live="polite">
            {!loading &&
              !error &&
              pagination &&
              `${pagination.total} ${pagination.total === 1 ? 'story' : 'stories'} found`}
          </p>
        </div>

        {loading ? (
          <LoadingState message="Discovering stories..." />
        ) : error ? (
          <ErrorState
            title="Stories could not be loaded"
            message={error.message}
            onRetry={retryDiscovery}
          />
        ) : pagination && page > Math.max(1, pagination.totalPages) ? (
          <LoadingState message="Finding the available page..." />
        ) : stories.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'No matching stories' : 'No published stories yet'}
            description={
              hasFilters
                ? 'Try a different title or genre to find your next adventure.'
                : 'New adventures will appear here when authors publish their stories.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {stories.map((story) => (
                <StoryCard key={story.id} story={story} genres={genres} covers={covers} />
              ))}
            </div>

            {pagination && (
              <div className="mt-10">
                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  total={pagination.total}
                  onPageChange={changePage}
                  disabled={loading}
                />
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
