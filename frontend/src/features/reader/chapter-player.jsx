import { useCallback, useEffect, useMemo, useState } from 'react';

import { ModalDialog } from '../../components/modal-dialog.jsx';
import { useI18n } from '../../i18n/i18n-context.js';
import { Challenge } from './challenge.jsx';
import { choiceDirection, cueDuration, DECISION_MS, splitIntoCues, TITLE_CARD_MS } from './cues.js';

const INTERACTIVE = 'button, a, input, textarea, select, summary, [role="dialog"], dialog';

function usePageVisible() {
  const [visible, setVisible] = useState(() => !document.hidden);

  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  return visible;
}

// Lets a subtitle appear word by word, as if somebody were telling it.
function SpokenWords({ text }) {
  return text.split(' ').map((word, index) => (
    <span key={index}>
      <span className="cine-word" style={{ animationDelay: `${index * 55}ms` }}>
        {word}
      </span>{' '}
    </span>
  ));
}

// Plays one chapter like a scene of an interactive film: a title card, subtitles that
// advance on their own (or on a tap), then a timed decision between the paths.
export function ChapterPlayer({
  title,
  transition = '',
  memory = '',
  body,
  eyebrow,
  choices,
  completed,
  ending,
  notice,
  locked,
  travel,
  timerOn,
  paused,
  headingRef,
  onChoose,
  onSuspense,
  onTimeUp,
  onCue,
  challenge = null,
  onChallengeResult,
  onChallengeResolve,
  shard = null,
  decisionMs = DECISION_MS,
}) {
  const { t, language } = useI18n();
  const visible = usePageVisible();

  // The film of a chapter: how the last choice played out, the title card, then the text.
  const lead = useMemo(() => splitIntoCues(transition, language), [transition, language]);
  const cues = useMemo(
    () => [...lead, title, ...splitIntoCues(body, language), ...splitIntoCues(memory, language)],
    [body, language, lead, memory, title],
  );
  const [cue, setCue] = useState(0);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [timeIsUp, setTimeIsUp] = useState(false);

  const titleCue = lead.length;
  const decisionCue = cues.length;
  const memoryCue = decisionCue - splitIntoCues(memory, language).length;
  const position = Math.min(cue, decisionCue);
  // A playable moment, when the chapter has one, stands between the text and the decision.
  const playing = position === decisionCue && Boolean(challenge) && !completed;
  const deciding = position === decisionCue && !playing;
  const halted = paused || !visible || transcriptOpen;

  const advance = useCallback(() => {
    setCue((current) => Math.min(current + 1, decisionCue));
  }, [decisionCue]);

  const skip = useCallback(() => setCue(decisionCue), [decisionCue]);

  // Subtitles move on by themselves, at a pace that follows their length.
  useEffect(() => {
    if (deciding || playing || halted) return undefined;
    const wait = position === titleCue ? TITLE_CARD_MS : cueDuration(cues[position]);
    const timer = setTimeout(advance, wait);
    return () => clearTimeout(timer);
  }, [advance, cues, deciding, halted, playing, position, titleCue]);

  // Tells the picture and the sound which sentence is on screen.
  useEffect(() => {
    onCue?.({
      text: position < decisionCue && position !== titleCue ? cues[position] : '',
      position,
      count: decisionCue + 1,
      // How much of the chapter's own text has been told: 1 with its last sentence.
      told: Math.min(Math.max((position - titleCue) / (memoryCue - 1 - titleCue || 1), 0), 1),
    });
  }, [cues, decisionCue, memoryCue, onCue, position, titleCue]);

  const timed =
    deciding && !completed && timerOn && !timeIsUp && choices.length > 0 && !locked && !halted;

  // The soundtrack's heartbeat follows the same clock as the visible timer.
  useEffect(() => {
    if (!timed || !onSuspense) return undefined;
    onSuspense(decisionMs);
    return () => onSuspense(0);
  }, [decisionMs, onSuspense, timed]);

  // Running out of time has a price, but the choice itself always stays with the reader.
  useEffect(() => {
    if (!timed) return undefined;
    const timer = setTimeout(() => {
      setTimeIsUp(true);
      onTimeUp?.();
    }, decisionMs);
    return () => clearTimeout(timer);
  }, [decisionMs, onTimeUp, timed]);

  useEffect(() => {
    function onKey(event) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof Element && event.target.closest(INTERACTIVE)) return;
      if (document.querySelector('dialog[open]') || transcriptOpen || playing) return;

      if (!deciding && [' ', 'Enter', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
        advance();
        return;
      }

      const numbered = choices[Number(event.key) - 1];
      if (deciding && !completed && !locked && numbered) {
        event.preventDefault();
        onChoose(numbered.id, choiceDirection(Number(event.key) - 1, choices.length));
        return;
      }

      if (deciding && !completed && !locked && choices.length === 2) {
        const index = { ArrowLeft: 0, ArrowRight: 1 }[event.key];
        if (index !== undefined) {
          event.preventDefault();
          onChoose(choices[index].id, choiceDirection(index, 2));
        }
      }
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, choices, completed, deciding, locked, onChoose, playing, transcriptOpen]);

  function onStageClick(event) {
    if (deciding || playing || transcriptOpen) return;
    if (event.target instanceof Element && event.target.closest(INTERACTIVE)) return;
    advance();
  }

  return (
    <main className={`cine ${timed ? 'is-timed' : ''}`} onClick={onStageClick}>
      {/* The whole chapter stays available to assistive technology at once. */}
      <div className="sr-only">
        <p>{eyebrow}</p>
        <h1 ref={headingRef} tabIndex={-1}>
          {title}
        </h1>
        {transition && <p>{transition}</p>}
        <p className="whitespace-pre-wrap">{body}</p>
        {memory && <p>{memory}</p>}
        <p role="status">
          {deciding &&
            !completed &&
            t('Choose what happens next. {count} paths are open.', { count: choices.length })}
        </p>
      </div>

      {notice && <div className="cine-notice">{notice}</div>}

      <div className="cine-stage" aria-hidden="true">
        {position === titleCue && (
          <div className="cine-title" key="title">
            <p className="eyebrow">{eyebrow}</p>
            <p className="mt-3 font-serif text-4xl font-bold sm:text-6xl">{title}</p>
          </div>
        )}

        {position !== titleCue && !deciding && !playing && (
          <p
            className={`cine-subtitle ${position < titleCue || position >= memoryCue ? 'is-transition' : ''}`}
            key={position}
          >
            <SpokenWords text={cues[position]} />
          </p>
        )}
      </div>

      {position > titleCue && !playing && !completed && shard}

      {playing && (
        <Challenge
          challenge={challenge}
          halted={halted || locked}
          onResult={onChallengeResult}
          onResolve={onChallengeResolve}
        />
      )}

      <div className="cine-bottom">
        {!deciding && !playing && (
          <div className="cine-controls">
            <div className="cine-progress" aria-hidden="true">
              {cues.map((_, index) => (
                <span
                  key={index}
                  className={index < position ? 'is-done' : index === position ? 'is-now' : ''}
                />
              ))}
            </div>

            <p className="cine-hint">
              <span className="touch-hidden">{t('Tap or press Space to continue')}</span>
              <span className="touch-only">{t('Tap to continue')}</span>
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                className="immersive-pill"
                onClick={() => setTranscriptOpen(true)}
              >
                {t('Show full text')}
              </button>
              <button type="button" className="immersive-pill" onClick={skip}>
                {t('Skip')} ⏭
              </button>
            </div>
          </div>
        )}

        {deciding && completed && ending}

        {deciding && !completed && (
          <nav aria-label={t('What happens next?')} className="cine-decision">
            {timeIsUp && !locked && (
              <p className="cine-late" role="status">
                {t('You hesitated, and the dark came closer. The choice is still yours.')}
              </p>
            )}
            {timed && (
              <div
                className="cine-timer"
                role="timer"
                aria-label={t('Time left to choose')}
                style={{ animationDuration: `${decisionMs}ms` }}
              />
            )}

            <div
              className={`grid gap-3 ${choices.length === 2 ? 'sm:grid-cols-2' : ''} ${choices.length === 3 ? 'lg:grid-cols-3' : ''} ${choices.length > 3 ? 'sm:grid-cols-2' : ''}`}
            >
              {choices.map((choice, index) => {
                const direction = choiceDirection(index, choices.length);
                const chosen = travel?.choiceId === choice.id;

                return (
                  <button
                    style={{ animationDelay: `${150 + index * 120}ms` }}
                    key={choice.id}
                    type="button"
                    disabled={locked}
                    onClick={() => onChoose(choice.id, direction)}
                    className={`immersive-choice cine-choice fade-up choice-${direction} ${chosen ? 'is-chosen' : ''}`}
                  >
                    <kbd className="cine-key" aria-hidden="true">
                      {index + 1}
                    </kbd>
                    {direction === 'left' && <span aria-hidden="true">←</span>}
                    <span className="min-w-0 flex-1 break-words">{choice.label}</span>
                    {direction !== 'left' && (
                      <span aria-hidden="true">{direction === 'right' ? '→' : '↑'}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {choices.length === 0 && (
              <p className="text-center text-white/75">
                {t('No choices are currently available.')}
              </p>
            )}

            <button
              type="button"
              className="cine-replay"
              disabled={locked}
              onClick={() => setTranscriptOpen(true)}
            >
              {t('Show full text')}
            </button>
          </nav>
        )}
      </div>

      <ModalDialog
        open={transcriptOpen}
        className="cine-transcript"
        label={title}
        onClose={() => setTranscriptOpen(false)}
      >
        <div className="immersive-panel">
          <p className="eyebrow">{eyebrow}</p>
          <p className="mt-2 font-serif text-3xl font-bold sm:text-4xl">{title}</p>
          {transition && (
            <p className="mt-5 font-serif text-lg italic leading-8 text-white/75">{transition}</p>
          )}
          <div className="drop-cap mt-5 whitespace-pre-wrap break-words font-serif text-lg leading-8 text-white/90 sm:text-xl sm:leading-9">
            {body}
          </div>
          {memory && (
            <p className="mt-5 font-serif text-lg italic leading-8 text-white/75">{memory}</p>
          )}
          <button
            type="button"
            className="immersive-pill mt-6"
            autoFocus
            onClick={() => setTranscriptOpen(false)}
          >
            {t('Back to the scene')}
          </button>
        </div>
      </ModalDialog>
    </main>
  );
}
