import { Button } from './ui.jsx';

export function Pagination({ page, totalPages, total, onPageChange, disabled = false }) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-4"
    >
      <div>
        <p className="font-medium text-ink">
          Page {page} of {totalPages}
        </p>

        {total !== undefined && <p className="text-sm text-muted">{total} results</p>}
      </div>

      <div className="flex items-center gap-3">
        <Button
          variant="secondary"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>

        <Button
          variant="secondary"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
