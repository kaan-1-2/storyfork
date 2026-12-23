// Turns a chapter into short subtitle cues and decides how long each stays on screen.

const MIN_CUE_LENGTH = 45;
const MAX_JOINED_LENGTH = 120;

function sentences(paragraph, language) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter(language, { granularity: 'sentence' });
    return [...segmenter.segment(paragraph)].map((part) => part.segment);
  }

  return paragraph.match(/[^.!?…]+(?:[.!?…]+["'”’)]*\s*|$)/g) || [paragraph];
}

export function splitIntoCues(text, language = 'en') {
  const cues = [];

  for (const paragraph of String(text || '').split(/\n+/)) {
    const local = [];
    let pending = '';

    for (const sentence of sentences(paragraph, language)) {
      let piece = sentence.trim();
      if (!piece) continue;

      if (pending) {
        piece = `${pending} ${piece}`;
        pending = '';
      }

      // A very short sentence joins its neighbour, so each subtitle has a similar weight.
      if (piece.length < MIN_CUE_LENGTH) {
        const last = local.at(-1);
        if (last && last.length + piece.length <= MAX_JOINED_LENGTH) {
          local[local.length - 1] = `${last} ${piece}`;
        } else {
          pending = piece;
        }
        continue;
      }

      local.push(piece);
    }

    if (pending) {
      if (local.length) local[local.length - 1] += ` ${pending}`;
      else local.push(pending);
    }

    cues.push(...local);
  }

  return cues;
}

export const TITLE_CARD_MS = 2800;
export const DECISION_MS = 12000;

export function cueDuration(cue) {
  return Math.min(8000, Math.max(2800, 1400 + cue.length * 48));
}

// Two choices split left and right; a lone choice (or the middle one) goes straight ahead.
export function choiceDirection(index, count) {
  if (count === 1) return 'forward';
  const middle = (count - 1) / 2;
  if (index < middle) return 'left';
  if (index > middle) return 'right';
  return 'forward';
}
