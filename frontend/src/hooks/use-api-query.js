import { useCallback, useEffect, useState } from 'react';

export function useApiQuery(load, { enabled = true } = {}) {
  const [attempt, setAttempt] = useState(0);

  const [state, setState] = useState({
    load: null,
    attempt: -1,
    data: null,
    error: null,
    loading: true,
  });

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    async function execute() {
      try {
        const data = await load(controller.signal);

        if (!active || controller.signal.aborted) {
          return;
        }

        setState({
          load,
          attempt,
          data,
          error: null,
          loading: false,
        });
      } catch (error) {
        if (!active || controller.signal.aborted || error.name === 'AbortError') {
          return;
        }

        setState({
          load,
          attempt,
          data: null,
          error,
          loading: false,
        });
      }
    }

    void execute();

    return () => {
      active = false;
      controller.abort();
    };
  }, [load, attempt, enabled]);

  const retry = useCallback(() => {
    setAttempt((previous) => previous + 1);
  }, []);

  if (!enabled) {
    return {
      data: null,
      error: null,
      loading: false,
      retry,
    };
  }

  const isCurrent = state.load === load && state.attempt === attempt;

  return {
    data: isCurrent ? state.data : null,
    error: isCurrent ? state.error : null,
    loading: !isCurrent || state.loading,
    retry,
  };
}
