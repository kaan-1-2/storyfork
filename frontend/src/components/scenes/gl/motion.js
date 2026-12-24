// How the camera moves between chapters, as plain numbers that can be tested without a
// graphics card. A view is [shift x, shift y, zoom, blur]; a zoom below 1 is closer.

export const TRAVEL_MS = 950;
export const PASSAGE_MS = 1700;

const CLOSE = 1 / 1.55;
const SIDE = { left: -1, right: 1, forward: 0, fade: 0 };

const clamp = (value) => Math.min(Math.max(value, 0), 1);
const easeIn = (value) => value ** 2.2;
const easeOut = (value) => 1 - (1 - value) ** 3;
const smooth = (value) => value * value * (3 - 2 * value);

function hash(text) {
  let value = 2166136261;
  for (const character of text) value = Math.imul(value ^ character.charCodeAt(0), 16777619);
  return value >>> 0;
}

// Ways to film a chapter: how much of the picture the camera gives up at the start and at
// the end of the move, where it drifts, and how far it tilts.
const MOVES = [
  { from: 1, to: 0.8, x: 0.2, y: 0, roll: 0 }, // slowly closer
  { from: 0.72, to: 0.96, x: 0, y: 0.3, roll: 0 }, // back, to see where we are
  { from: 0.8, to: 0.8, x: 1, y: 0, roll: 0 }, // along the scene
  { from: 0.62, to: 0.7, x: 0.35, y: 0.6, roll: 0.02 }, // close, looking for a detail
  { from: 0.86, to: 0.76, x: -0.8, y: 0.5, roll: -0.045 }, // askew
  { from: 0.78, to: 0.84, x: 0.1, y: 1, roll: 0.015 }, // rising
];
const MOVE_SECONDS = 38;

// The shot of a chapter. A place that comes back later in the story is filmed differently.
export function shotFor(seed) {
  if (!seed) return null;
  const value = hash(seed);
  return {
    ...MOVES[value % MOVES.length],
    side: value & 256 ? 1 : -1,
    lift: (((value >>> 9) & 255) / 255) * 2 - 1,
    at: (((value >>> 17) & 255) / 255) * 2 - 1,
    delay: (value >>> 5) % 40,
  };
}

// Where that camera is after `seconds`: offset x, offset y, zoom and roll. It never shows
// anything beyond the edges of the picture as the scene was composed. A `steady` camera moves
// less, for a scene about one thing that has to stay in sight.
export function framingAt(shot, seconds, aspect, steady = false) {
  if (!shot) return { frame: [0, 0, 1], roll: 0 };
  const progress = smooth(0.5 - 0.5 * Math.cos((Math.PI * seconds) / MOVE_SECONDS));
  const amount = steady ? 0.4 : 1;
  const roll = shot.roll * shot.side * (0.4 + 0.6 * progress) * amount;
  const zoom = 1 - (1 - shot.from - (shot.to - shot.from) * progress) * amount;
  // A tilted frame needs a little more room.
  const room = Math.max(0, (1 - zoom * (1 + Math.abs(roll) * Math.max(aspect, 1 / aspect))) / 2);
  const travel = progress * 2 - 1;
  const across = Math.min(Math.max(shot.at * 0.5 + shot.x * shot.side * travel, -1), 1);
  const up = Math.min(Math.max(shot.lift * 0.4 + shot.y * travel * 0.8, -1), 1);
  return { frame: [across * room * aspect, up * room, zoom], roll };
}

function lean(direction, amount) {
  return [
    SIDE[direction] * 0.15 * amount,
    0,
    1 - (1 - CLOSE) * amount,
    (direction === 'fade' ? 0.02 : 0.16) * amount,
  ];
}

// What the camera sees right now, or null when it stands still in the current scene.
export function viewsAt({ now, leaning, arrivedAt, passedFrom, hasLast }) {
  if (hasLast) {
    const progress = clamp((now - arrivedAt) / PASSAGE_MS);
    if (progress >= 1) return null;
    const away = passedFrom === 'fade' ? 0.12 * progress : 1 + 0.1 * progress;
    const rest = 1 - easeOut(progress);
    const [shift, , , blur] = lean(passedFrom, rest);
    return {
      old: lean(passedFrom, away),
      // The next scene keeps sliding the same way and comes to rest.
      next: [-shift * 0.55, 0, 1 - 0.16 * rest, blur * 0.5],
      mix: smooth(clamp(progress * 1.35)),
    };
  }
  if (!leaning) return null;

  const amount = easeIn(clamp((now - leaning.since) / TRAVEL_MS));
  if (!leaning.released) {
    const view = lean(leaning.direction, amount);
    return { old: view, next: view, mix: 0 };
  }
  // The choice could not be saved, so the camera steps back.
  const back = clamp((now - leaning.released) / 600);
  if (back >= 1) return null;
  const view = lean(leaning.direction, amount * (1 - smooth(back)));
  return { old: view, next: view, mix: 0 };
}
