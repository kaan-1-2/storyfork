import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  collectShard,
  newRunState,
  readStored,
  resolveChallenge,
  writeStored,
} from './run-state.js';

export function useRunState(playthroughId) {
  const key = `storyfork.run.${playthroughId}`;
  const [state, setState] = useState(() => readStored(key, newRunState()));

  useEffect(() => writeStored(key, state), [key, state]);

  const resolve = useCallback(
    (chapterId, result) => setState((current) => resolveChallenge(current, chapterId, result)),
    [],
  );
  const collect = useCallback(
    (chapterId) => setState((current) => collectShard(current, chapterId)),
    [],
  );

  return { state, resolve, collect };
}

// Remembers which endings of a story this reader has seen in this browser.
export function useFoundEndings(userId, storyId, endingId) {
  const key = `storyfork.endings.${userId}.${storyId}`;

  const found = useMemo(() => {
    const { ids } = readStored(key, { ids: [] });
    return endingId && !ids.includes(endingId) ? [...ids, endingId] : ids;
  }, [endingId, key]);

  useEffect(() => {
    if (endingId) writeStored(key, { ids: found });
  }, [endingId, found, key]);

  return found;
}
