import { useCallback, useId, useState } from 'react';
import { playthroughsApi } from '../../api/playthroughs.js';
import { useApiQuery } from '../../hooks/use-api-query.js';
import { useI18n } from '../../i18n/i18n-context.js';
import { Button, EmptyState, ErrorState, LoadingState } from '../../components/ui.jsx';

export function StoryStatistics({ storyId }) {
  const { t, tc, locale } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const query = useApiQuery(
    useCallback((signal) => playthroughsApi.getStatistics(storyId, { signal }), [storyId]),
    { enabled: expanded },
  );
  const stats = query.data;
  return (
    <section className="mt-5 border-t border-line pt-5" aria-label={t('Story statistics')}>
      <Button
        variant="secondary"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded((previous) => !previous)}
      >
        {expanded ? t('Hide statistics') : t('View statistics')}
      </Button>
      {expanded && (
        <div id={panelId} className="mt-5 space-y-5" aria-busy={query.loading}>
          {query.loading ? (
            <LoadingState message={t('Loading story statistics...')} />
          ) : query.error ? (
            <ErrorState
              title={t('Statistics could not be loaded')}
              message={query.error.message}
              onRetry={query.retry}
            />
          ) : (
            stats && (
              <>
                <dl className="grid gap-4 sm:grid-cols-3">
                  {[
                    [t('Starts'), stats.starts],
                    [t('Completions'), stats.completions],
                    [
                      t('Completion rate'),
                      new Intl.NumberFormat(locale, {
                        style: 'percent',
                        maximumFractionDigits: 1,
                      }).format(stats.completionRate),
                    ],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-paper p-4">
                      <dt className="text-sm text-muted">{label}</dt>
                      <dd className="mt-2 text-2xl font-semibold">{value}</dd>
                    </div>
                  ))}
                </dl>
                {stats.starts === 0 && (
                  <p role="status" className="text-muted">
                    {t('No reading journeys yet. Draft stories have no starts or completions.')}
                  </p>
                )}
                {stats.endings.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <caption className="mb-3 text-left font-serif text-xl">
                        {t('Ending outcomes')}
                      </caption>
                      <thead>
                        <tr className="border-b border-line">
                          <th scope="col" className="p-3">
                            {t('Ending')}
                          </th>
                          <th scope="col" className="p-3">
                            {t('Completed journeys')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.endings.map((ending) => (
                          <tr key={ending.chapterId} className="border-b border-line">
                            <th scope="row" className="break-words p-3 font-normal">
                              {tc(ending.title)}
                            </th>
                            <td className="p-3">{ending.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState
                    title={t('No ending outcomes yet')}
                    description={t(
                      'Ending counts will appear after endings are added to this story.',
                    )}
                  />
                )}
                <p className="text-sm text-muted">
                  {t(
                    'Counts include committed reading journeys. Reader identities and private reading paths are never shown.',
                  )}
                </p>
                <Button variant="secondary" onClick={query.retry}>
                  {t('Refresh statistics')}
                </Button>
              </>
            )
          )}
        </div>
      )}
    </section>
  );
}
