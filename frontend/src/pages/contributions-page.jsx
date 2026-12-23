import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';

import { personalApi } from '../api/personal.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { Pagination } from '../components/pagination.jsx';
import {
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/ui.jsx';
import { useI18n } from '../i18n/i18n-context.js';

const STATUS_LABELS = {
  published: 'Published',
  hidden: 'Hidden by a moderator',
  deleted: 'Removed by you',
};

export function ContributionsPage() {
  const { t, tc } = useI18n();
  const [page, setPage] = useState(1);
  const load = useCallback(
    (signal) => personalApi.listContributions({ page, pageSize: 12 }, { signal }),
    [page],
  );
  const query = useApiQuery(load);
  const rows = query.data?.data ?? [];
  const pagination = query.data?.pagination;

  return (
    <div className="page-width py-12 sm:py-16">
      <PageHeader
        eyebrow={t('Your contributions')}
        title={t('Parts you added to shared stories')}
        description={t('Every continuation you write becomes a choice for the next reader.')}
      />

      <div className="mt-10">
        {query.loading ? (
          <LoadingState message={t('Loading your contributions...')} />
        ) : query.error ? (
          <ErrorState
            title={t('Contributions could not be loaded')}
            message={query.error.message}
            onRetry={query.retry}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title={t('No contributions yet')}
            description={t('Open a community story and write what happens next.')}
            action={<ButtonLink to="/community">{t('Browse community stories')}</ButtonLink>}
          />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {rows.map(({ part, story, openingAvailable }) => {
              const to = `/community/${encodeURIComponent(story.id)}/parts/${encodeURIComponent(part.id)}`;
              const readable = openingAvailable && part.status === 'published';

              return (
                <li key={part.id} className="fade-up">
                  <Card className="flex h-full flex-col gap-2">
                    <p className="eyebrow">
                      {t(STATUS_LABELS[part.status])} · {t('step {step}', { step: part.depth })}
                      {part.isEnding ? ` · ${t('ending')}` : ''}
                    </p>
                    <h2 className="break-words font-serif text-2xl text-ink">
                      {readable ? tc(part.title) : t('Unavailable part')}
                    </h2>
                    <p className="text-sm text-muted">
                      {openingAvailable
                        ? t('In "{title}"', { title: tc(story.title) })
                        : t('This story is no longer available.')}
                      {' · '}
                      {part.availableChildCount === 1
                        ? t('1 reader continued it')
                        : t('{count} readers continued it', { count: part.availableChildCount })}
                    </p>
                    {openingAvailable && (
                      <div className="mt-auto pt-3">
                        <Link className="text-link" to={to}>
                          {t('Open in the story')} {'\u2192'}
                        </Link>
                      </div>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}

        {pagination && (
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={setPage}
          />
        )}
      </div>
    </div>
  );
}
