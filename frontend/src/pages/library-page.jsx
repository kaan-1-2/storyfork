import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';

import { personalApi } from '../api/personal.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { Pagination } from '../components/pagination.jsx';
import { ButtonLink, Card, ErrorState, LoadingState, PageHeader } from '../components/ui.jsx';
import { useI18n } from '../i18n/i18n-context.js';

const PAGE_SIZE = 6;

function useSection(section) {
  const [page, setPage] = useState(1);
  const load = useCallback(
    (signal) => personalApi.listLibrary(section, { page, pageSize: PAGE_SIZE }, { signal }),
    [section, page],
  );

  return { query: useApiQuery(load), setPage };
}

function Section({ title, description, section, empty, renderRow }) {
  const { t } = useI18n();
  const { query, setPage } = useSection(section);
  const rows = query.data?.data ?? [];
  const pagination = query.data?.pagination;

  return (
    <section aria-labelledby={`${section}-title`} className="fade-up">
      <div className="mb-4">
        <h2 id={`${section}-title`} className="font-serif text-3xl text-ink">
          {title}
        </h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>

      {query.loading ? (
        <LoadingState message={t('Loading {section}...', { section: title })} />
      ) : query.error ? (
        <ErrorState
          title={t('{section} could not be loaded', { section: title })}
          message={query.error.message}
          onRetry={query.retry}
        />
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-surface p-6 text-muted">
          {empty}
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">{rows.map(renderRow)}</ul>
      )}

      {pagination && (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          onPageChange={setPage}
        />
      )}
    </section>
  );
}

function Row({ to, eyebrow, title, detail, action }) {
  return (
    <li>
      <Card className="flex h-full flex-col gap-3">
        <p className="eyebrow">{eyebrow}</p>
        <h3 className="break-words font-serif text-2xl text-ink">
          <Link to={to} className="hover:text-plum hover:underline">
            {title}
          </Link>
        </h3>
        {detail && <p className="text-sm text-muted">{detail}</p>}
        <div className="mt-auto pt-2">
          <ButtonLink to={to} variant="secondary">
            {action}
          </ButtonLink>
        </div>
      </Card>
    </li>
  );
}

export function LibraryPage() {
  const { t, tc } = useI18n();
  return (
    <div className="page-width space-y-14 py-12 sm:py-16">
      <PageHeader
        eyebrow={t('Your library')}
        title={t('Everything you are reading')}
        description={t(
          'Pick up a story where you left it, revisit your favorites, and return to your bookmarks.',
        )}
      />

      <Section
        section="progress"
        title={t('Continue reading')}
        description={t('Your latest journey in each branching story.')}
        empty={t('You have not started a branching story yet.')}
        renderRow={(row) => (
          <Row
            key={row.playthroughId}
            to={`/read/${encodeURIComponent(row.playthroughId)}`}
            eyebrow={
              row.status === 'completed'
                ? t('Ending reached')
                : t('{count} choices made', { count: row.step })
            }
            title={tc(row.story.title)}
            detail={t('By {author}', { author: row.story.author.displayName })}
            action={row.status === 'completed' ? t('See your ending') : t('Resume')}
          />
        )}
      />

      <Section
        section="favorites"
        title={t('Favorites')}
        description={t('Branching stories you saved.')}
        empty={t('Add a story to your favorites from its page.')}
        renderRow={(row) => (
          <Row
            key={row.id}
            to={`/stories/${encodeURIComponent(row.id)}`}
            eyebrow={t('Favorite')}
            title={tc(row.title)}
            detail={tc(row.description)}
            action={t('Open story')}
          />
        )}
      />

      <Section
        section="bookmarks"
        title={t('Bookmarks')}
        description={t('Your saved place in community stories.')}
        empty={t('Bookmark a spot while reading a community story.')}
        renderRow={(row) => (
          <Row
            key={row.story.id}
            to={
              row.partId
                ? `/community/${encodeURIComponent(row.story.id)}/parts/${encodeURIComponent(row.partId)}`
                : `/community/${encodeURIComponent(row.story.id)}`
            }
            eyebrow={row.partUnavailable ? t('Bookmarked part was removed') : t('Bookmark')}
            title={tc(row.story.title)}
            detail={t('{count} continuations so far', { count: row.story.partCount })}
            action={t('Return to your spot')}
          />
        )}
      />
    </div>
  );
}
