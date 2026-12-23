import { useEffect } from 'react';

export function usePageCorrection(page, pagination, pageKey, setParams) {
  useEffect(() => {
    if (!pagination || page <= Math.max(1, pagination.totalPages)) return;
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (pagination.totalPages > 1) next.set(pageKey, String(pagination.totalPages));
        else next.delete(pageKey);
        return next;
      },
      { replace: true },
    );
  }, [page, pagination, pageKey, setParams]);
}
