// The playful side of a reading journey: candles, echo shards, and endings found. It lives
// in this browser only; the server stays the one source of truth for story progress.

export const MAX_CANDLES = 3;

// Fewer candles leave less time to decide.
const DECISION_BY_CANDLES = [7000, 9000, 12000, 14000];

export function newRunState() {
  return { candles: MAX_CANDLES, shards: [], resolved: {} };
}

export function decisionTime(candles) {
  return DECISION_BY_CANDLES[Math.max(0, Math.min(candles, MAX_CANDLES))];
}

// result is 'won', 'lost' or 'skipped'. A chapter counts once, so reloading cannot repeat it.
export function resolveChallenge(state, chapterId, result) {
  if (Object.hasOwn(state.resolved, chapterId)) return state;
  const change = { won: 1, lost: -1 }[result] ?? 0;
  return {
    ...state,
    candles: Math.max(0, Math.min(MAX_CANDLES, state.candles + change)),
    resolved: { ...state.resolved, [chapterId]: result },
  };
}

export function collectShard(state, chapterId) {
  if (state.shards.includes(chapterId)) return state;
  return { ...state, shards: [...state.shards, chapterId] };
}

export function rankFor(state) {
  if (state.candles === MAX_CANDLES && state.shards.length >= 10) return 'Keeper of the Last Echo';
  if (state.candles > 0) return 'The One Who Came Back';
  return 'Touched by the Dark';
}

export function readStored(key, fallback) {
  try {
    return { ...fallback, ...JSON.parse(window.localStorage.getItem(key)) };
  } catch {
    return fallback;
  }
}

export function writeStored(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable; the journey still works for this visit.
  }
}
