import { useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { communityApi } from '../api/community.js';
import { storiesApi } from '../api/stories.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { Pagination } from '../components/pagination.jsx';
import { TextField, SelectField } from '../components/forms.jsx';
import { Button, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui.jsx';
import { CommunityStoryCard } from '../features/community/community-cards.jsx';
import { COMMUNITY_GENRES, readCommunityFilters } from '../features/community/community-state.js';

export function CommunityDiscoveryPage() {
  const [params, setParams] = useSearchParams();
  const { q, genre, sort, page } = readCommunityFilters(params);
  const catalogue = useApiQuery(useCallback((signal) => storiesApi.getCatalogue({ signal }), []));
  const openings = useApiQuery(
    useCallback(
      (signal) => communityApi.listOpenings({ q, genre, sort, page, pageSize: 12 }, { signal }),
      [q, genre, sort, page],
    ),
  );
  const pagination = openings.data?.pagination;
  const loading = catalogue.loading || openings.loading;
  const error = catalogue.error || openings.error;
  const filtered = Boolean(q || genre || sort === 'title');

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

  function filter(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    const search = String(form.get('q') || '')
      .trim()
      .slice(0, 120);
    if (search) next.set('q', search);
    if (COMMUNITY_GENRES.includes(form.get('genre'))) next.set('genre', form.get('genre'));
    if (form.get('sort') === 'title') next.set('sort', 'title');
    setParams(next);
  }

  return (
    <div className="page-width py-12 sm:py-16">
      <PageHeader
        eyebrow="Pass the pen"
        title="Stories we write together"
        description="Start with a shared opening. Read someone else's continuation, write your own, or discover another direction. Every branch has a new voice."
      />
      <section
        className="rounded-2xl border border-line bg-white p-5 sm:p-7"
        aria-labelledby="community-filters"
      >
        <h2 id="community-filters" className="font-serif text-2xl">
          Find an opening
        </h2>
        <form key={JSON.stringify([q, genre, sort])} onSubmit={filter} className="mt-5 space-y-5">
          <div className="grid gap-5 md:grid-cols-[2fr_1fr_1fr]">
            <TextField
              label="Search by title"
              name="q"
              type="search"
              defaultValue={q}
              maxLength={120}
            />
            <SelectField
              label="Genre"
              name="genre"
              defaultValue={genre}
              disabled={catalogue.loading}
              options={[
                { value: '', label: 'All genres' },
                ...(catalogue.data?.genres || []).map((g) => ({ value: g.key, label: g.label })),
              ]}
            />
            <SelectField
              label="Sort by"
              name="sort"
              defaultValue={sort}
              options={[
                { value: 'newest', label: 'Newest first' },
                { value: 'title', label: 'Title (A–Z)' },
              ]}
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="submit">Apply filters</Button>
            <Button
              variant="secondary"
              onClick={(event) => {
                event.currentTarget.form?.reset();
                setParams(new URLSearchParams());
              }}
            >
              Clear filters
            </Button>
          </div>
        </form>
      </section>
      <section className="mt-10" aria-labelledby="community-results" aria-busy={loading}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 id="community-results" className="font-serif text-3xl">
            {filtered ? 'Search results' : 'Choose your beginning'}
          </h2>
          <p className="text-sm text-muted" aria-live="polite">
            {!loading &&
              !error &&
              pagination &&
              `${pagination.total} ${pagination.total === 1 ? 'opening' : 'openings'}`}
          </p>
        </div>
        {loading ? (
          <LoadingState message="Finding shared stories..." />
        ) : error ? (
          <ErrorState
            title="Openings could not be loaded"
            message={error.message}
            onRetry={() => {
              catalogue.retry();
              openings.retry();
            }}
          />
        ) : !openings.data?.data.length ? (
          <EmptyState
            title={filtered ? 'No matching openings' : 'No shared openings yet'}
            description={
              filtered
                ? 'Try another title or genre.'
                : 'New beginnings will appear here when they are published.'
            }
            action={
              filtered && (
                <Button variant="secondary" onClick={() => setParams(new URLSearchParams())}>
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {openings.data.data.map((story) => (
                <CommunityStoryCard
                  key={story.id}
                  story={story}
                  genres={catalogue.data.genres}
                  covers={catalogue.data.covers}
                />
              ))}
            </div>
            <Pagination
              {...pagination}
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
  );
}
