import { useCallback } from 'react';
import { useParams } from 'react-router-dom';

import { adminApi } from '../api/admin.js';
import { storiesApi } from '../api/stories.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { ButtonLink, EmptyState, ErrorState, LoadingState } from '../components/ui.jsx';
import { OpeningEditorForm } from '../features/admin/opening-editor-form.jsx';
import { useI18n } from '../i18n/i18n-context.js';

function OpeningEditorContent({ openingId }) {
  const { t } = useI18n();
  const creating = openingId === 'new';

  const loadCatalogue = useCallback((signal) => storiesApi.getCatalogue({ signal }), []);

  const loadOpening = useCallback(
    (signal) => adminApi.getOpening(openingId, { signal }),
    [openingId],
  );

  const catalogueQuery = useApiQuery(loadCatalogue);
  const openingQuery = useApiQuery(loadOpening, { enabled: !creating });

  // A malformed or deleted opening ID gets the same answer as a missing one.
  if (openingQuery.error?.status === 404 || openingQuery.error?.code === 'VALIDATION_ERROR') {
    return (
      <EmptyState
        title={t('Opening not found')}
        description={t('This opening does not exist or has been deleted.')}
        action={<ButtonLink to="/admin">{t('Return to admin')}</ButtonLink>}
      />
    );
  }

  if (catalogueQuery.loading || openingQuery.loading) {
    return (
      <LoadingState
        message={creating ? t('Preparing the editor...') : t('Loading the opening...')}
      />
    );
  }

  if (catalogueQuery.error || openingQuery.error) {
    return (
      <ErrorState
        title={t('The editor could not be loaded')}
        message={(catalogueQuery.error || openingQuery.error).message}
        onRetry={() => {
          catalogueQuery.retry();
          openingQuery.retry();
        }}
      />
    );
  }

  return (
    <OpeningEditorForm
      opening={creating ? null : openingQuery.data}
      genres={catalogueQuery.data?.genres ?? []}
      covers={catalogueQuery.data?.covers ?? []}
    />
  );
}

export function AdminOpeningEditorPage() {
  const { openingId } = useParams();
  const { t } = useI18n();

  return (
    <div className="page-width py-10 sm:py-16">
      <div className="mb-6">
        <ButtonLink to="/admin" variant="secondary">
          {'\u2190'} {t('Back to admin')}
        </ButtonLink>
      </div>

      <OpeningEditorContent key={openingId} openingId={openingId} />
    </div>
  );
}
