import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

export function useFoundation() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ loading: true, health: null, catalogue: null, error: null });
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const [health, catalogue] = await Promise.allSettled([
        getJson('/api/v1/health', { signal: controller.signal }),
        getJson('/api/v1/catalogue', { signal: controller.signal }),
      ]);
      if (controller.signal.aborted) return;
      setState({
        loading: false,
        health: health.status === 'fulfilled' ? health.value : null,
        catalogue: catalogue.status === 'fulfilled' ? catalogue.value : null,
        error:
          health.status === 'rejected' || catalogue.status === 'rejected'
            ? 'We could not connect to every service. Please try again.'
            : null,
      });
    }
    void load();
    return () => controller.abort();
  }, [attempt]);
  return {
    ...state,
    retry: () => {
      setState((previous) => ({ ...previous, loading: true, error: null }));
      setAttempt((value) => value + 1);
    },
  };
}
