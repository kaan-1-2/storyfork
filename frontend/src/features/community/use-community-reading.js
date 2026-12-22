import { useEffect, useState } from 'react';

// Refresh permissions/path state without unmounting an in-progress form. A failed
// refresh keeps only the data needed for draft recovery; the page redacts unavailable text.
export function useCommunityReading(load) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ load: null, attempt: -1, data: null, error: null });
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    load(controller.signal).then(
      (data) => {
        if (active && !controller.signal.aborted) setState({ load, attempt, data, error: null });
      },
      (error) => {
        if (active && !controller.signal.aborted && error.name !== 'AbortError') {
          setState((previous) => ({ load, attempt, data: previous.data, error }));
        }
      },
    );
    return () => {
      active = false;
      controller.abort();
    };
  }, [load, attempt]);
  return {
    data: state.data,
    error: state.load === load && state.attempt === attempt ? state.error : null,
    loading: state.load !== load || state.attempt !== attempt,
    retry: () => setAttempt((previous) => previous + 1),
  };
}
