import { useEffect, useRef, useState } from 'react';

import { useI18n } from '../../i18n/i18n-context.js';

const MASH_STEP = 0.085;
const MASH_DRAIN = 0.24;
const ZONE_WIDTH = 0.2;
const LIGHT_RADIUS = 0.13;
const LIGHT_DWELL = 0.35;
const RESULT_MS = 1100;
const ACTION_KEYS = [' ', 'Enter'];
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const HOW_TO = {
  hold: 'Press and hold (or hold Space)',
  mash: 'Tap as fast as you can (or press Space)',
  timing: 'Tap when the light is in the zone (or press Space)',
  light: 'Move your lantern with the pointer or the arrow keys',
};
const ACTION = { hold: 'Hold', mash: 'Again!', timing: 'Now!' };

function hiddenThings(count) {
  // One per vertical band, so they never overlap.
  return Array.from({ length: count }, (_, index) => ({
    x: (index + 0.25 + Math.random() * 0.5) / count,
    y: 0.2 + Math.random() * 0.4,
    dwell: 0,
    found: false,
  }));
}

function createGame({ type, goal }) {
  return {
    left: null,
    progress: 0,
    pressed: false,
    clock: 0,
    marker: 0,
    zone: 0.5,
    hits: 0,
    light: { x: 0.5, y: 0.45 },
    move: [0, 0],
    things: type === 'light' ? hiddenThings(goal) : [],
  };
}

// One playable moment. Calls onResolve('won' | 'lost' | 'skipped') exactly once.
export function Challenge({ challenge, halted, onResult, onResolve }) {
  const { t, tc } = useI18n();
  const { type, seconds, goal, prompt } = challenge;
  const game = useRef(null);
  const [view, setView] = useState(() => ({ ...createGame(challenge), left: seconds }));
  const [result, setResult] = useState(null);
  const arena = useRef(null);

  useEffect(() => {
    if (result) {
      const timer = setTimeout(() => onResolve(result), RESULT_MS);
      return () => clearTimeout(timer);
    }
    if (halted) return undefined;

    game.current ??= { ...createGame(challenge), left: seconds };
    const state = game.current;
    let frame = 0;
    let previous = performance.now();

    function finish(outcome) {
      setResult(outcome);
      onResult(outcome);
    }

    function press() {
      if (state.pressed) return;
      state.pressed = true;
      if (type === 'mash') state.progress += MASH_STEP;
      if (type === 'timing') {
        const inside = Math.abs(state.marker - state.zone) < ZONE_WIDTH / 2;
        state.hits = Math.max(0, state.hits + (inside ? 1 : -1));
        if (inside) state.zone = 0.15 + Math.random() * 0.7;
        state.progress = state.hits / goal;
      }
    }
    function release() {
      state.pressed = false;
    }

    function step(now) {
      const delta = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      state.left -= delta;
      state.clock += delta;

      if (type === 'hold') {
        state.progress += state.pressed ? delta / goal : -delta * 0.6;
      } else if (type === 'mash') {
        state.progress -= MASH_DRAIN * delta;
      } else if (type === 'timing') {
        // The marker speeds up with every hit.
        state.marker = 0.5 - 0.5 * Math.cos(state.clock * (2 + state.hits * 0.5));
      } else {
        state.light.x = Math.min(1, Math.max(0, state.light.x + state.move[0] * delta * 0.6));
        state.light.y = Math.min(1, Math.max(0, state.light.y + state.move[1] * delta * 0.6));
        const box = arena.current.getBoundingClientRect();
        const unit = Math.min(box.width, box.height) || 1;
        for (const thing of state.things) {
          const distance = Math.hypot(
            ((thing.x - state.light.x) * box.width) / unit,
            ((thing.y - state.light.y) * box.height) / unit,
          );
          thing.dwell = distance < LIGHT_RADIUS ? thing.dwell + delta : 0;
          if (thing.dwell > LIGHT_DWELL) thing.found = true;
        }
        state.progress = state.things.filter((thing) => thing.found).length / goal;
      }

      state.progress = Math.max(0, state.progress);
      setView({
        ...state,
        light: { ...state.light },
        things: state.things.map((it) => ({ ...it })),
      });
      if (state.progress >= 1) finish('won');
      else if (state.left <= 0) finish('lost');
      else frame = requestAnimationFrame(step);
    }

    function onKeyDown(event) {
      if (ARROWS[event.key] && type === 'light') {
        event.preventDefault();
        state.move = ARROWS[event.key];
      }
      if (!ACTION_KEYS.includes(event.key) || type === 'light') return;
      if (event.target instanceof Element && event.target.closest('[data-skip], header')) return;
      event.preventDefault();
      if (!event.repeat) press();
    }
    function onKeyUp(event) {
      if (ARROWS[event.key]) state.move = [0, 0];
      if (ACTION_KEYS.includes(event.key)) release();
    }
    function onPointerDown(event) {
      if (event.target instanceof Element && event.target.closest('[data-action]')) press();
      if (type === 'light') onPointerMove(event);
    }
    function onPointerMove(event) {
      if (type !== 'light') return;
      const box = arena.current.getBoundingClientRect();
      state.light.x = (event.clientX - box.left) / box.width;
      state.light.y = (event.clientY - box.top) / box.height;
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    frame = requestAnimationFrame(step);

    return () => {
      release();
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
    };
  }, [challenge, goal, halted, onResolve, onResult, result, seconds, type]);

  const progress = Math.min(1, view.progress);

  return (
    <section
      ref={arena}
      className={`challenge challenge-${type} ${result ? `is-${result}` : ''}`}
      aria-label={tc(t(prompt))}
      style={{ '--x': `${view.light.x * 100}%`, '--y': `${view.light.y * 100}%` }}
    >
      {type === 'light' && (
        <>
          <div className="challenge-dark" aria-hidden="true" />
          {view.things.map((thing, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={`challenge-thing ${thing.found ? 'is-found' : ''}`}
              style={{
                left: `${thing.x * 100}%`,
                top: `${thing.y * 100}%`,
                opacity: thing.found ? 1 : Math.min(1, thing.dwell * 5),
              }}
            >
              {['ᛟ', 'ᚱ', 'ᛉ'][index % 3]}
            </span>
          ))}
        </>
      )}

      <div className="challenge-panel">
        <p className="challenge-prompt" role="status">
          {result === 'won'
            ? t('You made it')
            : result === 'lost'
              ? t('It heard you')
              : tc(t(prompt))}
        </p>
        {!result && <p className="challenge-how">{t(HOW_TO[type])}</p>}

        {type === 'timing' && !result && (
          <div className="challenge-track" aria-hidden="true">
            <span
              className="challenge-zone"
              style={{
                left: `${(view.zone - ZONE_WIDTH / 2) * 100}%`,
                width: `${ZONE_WIDTH * 100}%`,
              }}
            />
            <span className="challenge-marker" style={{ left: `${view.marker * 100}%` }} />
          </div>
        )}

        {type !== 'light' && !result && (
          <button
            type="button"
            data-action
            autoFocus
            className={`challenge-button ${view.pressed ? 'is-pressed' : ''}`}
            style={{ '--progress': progress }}
          >
            {t(ACTION[type])}
          </button>
        )}

        {!result && (
          <>
            <div
              className="challenge-time"
              aria-hidden="true"
              style={{ transform: `scaleX(${Math.max(0, view.left / seconds)})` }}
            />
            <button
              type="button"
              data-skip
              className="cine-replay"
              onClick={() => onResolve('skipped')}
            >
              {t('Skip this moment')}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
