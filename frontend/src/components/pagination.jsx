import { Button } from './ui.jsx';
import { useI18n } from '../i18n/i18n-context.js';

export function Pagination({ page, totalPages, total, onPageChange, disabled = false }) {
  const { t } = useI18n();
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label={t('Pagination')}
      className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4"
    >
      <div>
        <p className="font-medium text-ink">
          {t('Page {page} of {totalPages}', { page, totalPages })}
        </p>

        {total !== undefined && (
          <p className="text-sm text-muted">{t('{total} results', { total })}</p>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Button
          variant="secondary"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          {t('Previous')}
        </Button>

        <Button
          variant="secondary"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          {t('Next')}
        </Button>
      </div>
    </nav>
  );
}
