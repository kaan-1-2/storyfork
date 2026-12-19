import { useCallback, useEffect } from 'react';
import { useBlocker } from 'react-router-dom';

export function useUnsavedChanges(isDirty, isSaving = false) {
  const shouldWarn = isDirty || isSaving;

  const shouldBlock = useCallback(
    ({ currentLocation, nextLocation }) =>
      shouldWarn &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search ||
        currentLocation.hash !== nextLocation.hash),
    [shouldWarn],
  );

  const blocker = useBlocker(shouldBlock);

  useEffect(() => {
    if (!shouldWarn) {
      return;
    }

    function handleBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [shouldWarn]);

  return {
    blocked: blocker.state === 'blocked',
    proceed: blocker.proceed,
    reset: blocker.reset,
    isSaving,
  };
}
