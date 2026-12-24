import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { playthroughsApi } from '../api/playthroughs.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { ConfirmDialog } from '../components/confirm-dialog.jsx';
import { ModalDialog } from '../components/modal-dialog.jsx';
import {
  Alert,
  Button,
  ButtonLink,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/ui.jsx';
import { CinematicScene } from '../components/scenes/cinematic-scene.jsx';
import { filmingOf, pickScene } from '../components/scenes/scene-picker.js';
import { LanguageSwitcher } from '../i18n/i18n.jsx';
import { ChapterPlayer } from '../features/reader/chapter-player.jsx';
import { FateMap } from '../features/reader/fate-map.jsx';
import { languageOf, lookFor, momentFor, paceFor } from '../features/reader/director.js';
import { challengeFor, isGameStory } from '../features/reader/challenges.js';
import { decisionTime, MAX_CANDLES, rankFor } from '../features/reader/run-state.js';
import { useFoundEndings, useRunState } from '../features/reader/use-run-state.js';
import { useAuth } from '../features/auth/auth-context.js';
import { storiesApi } from '../api/stories.js';
import { memoryFor } from '../features/reader/memories.js';
import { transitionFor } from '../features/reader/transitions.js';
import { useSoundscape } from '../features/reader/use-soundscape.js';
import { useI18n } from '../i18n/i18n-context.js';

// How long the camera travels toward the chosen path before the next scene arrives.
const TRAVEL_MS = 950;
// The story reaches full tension at this many choices.
const FULL_TENSION_STEP = 14;
const TIMER_KEY = 'storyfork.choiceTimer';

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(document.fullscreenElement));

  useEffect(() => {
    const update = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  return {
    isFullscreen,
    toggleFullscreen,
    fullscreenSupported: Boolean(document.documentElement.requestFullscreen),
  };
}

// A steady pseudo-random spot for a chapter's shard, so it stays put between visits.
function shardSpot(chapterId) {
  let hash = 7;
  for (const character of chapterId) hash = (hash * 31 + character.charCodeAt(0)) % 9973;
  return { left: `${12 + (hash % 76)}%`, top: `${16 + ((hash * 7) % 34)}%` };
}

function ReaderContent({ playthroughId }) {
  const navigate = useNavigate();
  const { t, tc, locale, language } = useI18n();

  const loadRun = useCallback(
    (signal) => playthroughsApi.get(playthroughId, { signal }),
    [playthroughId],
  );

  const runQuery = useApiQuery(loadRun);

  const [updatedRun, setUpdatedRun] = useState(null);
  const [pending, setPending] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [retryAction, setRetryAction] = useState(null);
  const [travel, setTravel] = useState(null);
  const [mapOpen, setMapOpen] = useState(false);
  const { isFullscreen, toggleFullscreen, fullscreenSupported } = useFullscreen();
  const [timerOn, setTimerOn] = useState(() => localStorage.getItem(TIMER_KEY) !== 'off');

  const actionLock = useRef(false);
  const pendingRequest = useRef(null);
  const chapterHeading = useRef(null);

  const run = updatedRun || runQuery.data;

  // The original (untranslated) chapter text picks the scene, so both languages match.
  const scene = run?.currentChapter
    ? pickScene({
        title: run.currentChapter.title,
        body: run.currentChapter.body,
        isEnding: run.currentChapter.isEnding,
      })
    : null;

  const tension = run ? Math.min(run.step / FULL_TENSION_STEP, 1) : 0;
  const {
    soundOn,
    soundSupported,
    toggleSound,
    playChoice,
    playCollect,
    playScare,
    setSuspense,
    setMood,
  } = useSoundscape({
    scene,
    chapterId: run?.currentChapter?.id,
    tension,
    completed: run?.status === 'completed',
  });

  // Light, weather and air of this chapter, then what happens in it sentence by sentence.
  const currentChapter = run?.currentChapter;
  // A member's story may be written in another language than the interface.
  const spoken = languageOf(tc(currentChapter?.body));
  const look = useMemo(
    () =>
      currentChapter
        ? {
            ...lookFor({ ...currentChapter, scene }),
            ...filmingOf(currentChapter.title, scene, spoken),
          }
        : null,
    [currentChapter, scene, spoken],
  );
  const [moment, setMoment] = useState(null);
  const [told, setTold] = useState(0);
  const lastMoment = useRef(null);
  const onCue = useCallback(
    ({ text, position, count, told: share }) => {
      const { kind } = momentFor(text, lastMoment.current, spoken);
      lastMoment.current = kind;
      setMoment({ kind });
      setTold(share);
      setMood({ kind, pace: paceFor({ text, position, count, tension, language: spoken }) });
    },
    [setMood, spoken, tension],
  );

  const { user } = useAuth();
  const { state: game, resolve, collect } = useRunState(playthroughId);
  const [scared, setScared] = useState(false);
  const chapterId = run?.currentChapter?.id;
  const chapterTitle = run?.currentChapter?.title;
  const storyId = run?.storyId;
  const finished = run?.status === 'completed';
  const playable = isGameStory(storyId);

  const challenge = useMemo(
    () =>
      chapterId && !Object.hasOwn(game.resolved, chapterId)
        ? challengeFor(storyId, chapterTitle)
        : null,
    [chapterId, chapterTitle, game.resolved, storyId],
  );
  const onChallengeResult = useCallback(
    (result) => {
      if (result === 'won') playCollect();
      else {
        playScare();
        setScared(true);
      }
    },
    [playCollect, playScare],
  );
  const onChallengeResolve = useCallback(
    (result) => {
      setScared(false);
      resolve(chapterId, result);
    },
    [chapterId, resolve],
  );

  // Hesitating too long costs a candle, once per chapter.
  const onTimeUp = useCallback(() => {
    playScare();
    if (playable) resolve(`${chapterId}:time`, 'lost');
  }, [chapterId, playScare, playable, resolve]);

  const foundEndings = useFoundEndings(user?.id, storyId, finished ? chapterId : null);
  const loadStory = useCallback((signal) => storiesApi.getStory(storyId, { signal }), [storyId]);
  const storyQuery = useApiQuery(loadStory, { enabled: finished });

  // The map grows with every choice. The journey does not depend on it, so a failed request
  // only hides the extras.
  const mapStep = run?.step;
  const loadMap = useCallback(
    (signal) => {
      void mapStep;
      return playthroughsApi.getMap(playthroughId, { signal });
    },
    [mapStep, playthroughId],
  );
  const mapQuery = useApiQuery(loadMap, { enabled: mapStep !== undefined });

  // The reader takes over the whole window, so the page behind it must not scroll.
  const immersive = Boolean(run);
  useEffect(() => {
    if (!immersive) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [immersive]);

  function reloadProgress() {
    pendingRequest.current = null;
    setUpdatedRun(null);
    setRetryAction(null);
    setRequestError('');
    runQuery.retry();
  }

  async function submitAction(type, choiceId = null, direction = 'forward') {
    if (actionLock.current || !run) return;

    actionLock.current = true;
    setPending(true);
    setRequestError('');
    setConfirmOpen(false);

    try {
      if (!pendingRequest.current) {
        pendingRequest.current = {
          type,
          choiceId,
          expectedStep: run.step,
          clientRequestId: crypto.randomUUID(),
        };
      }

      const request = pendingRequest.current;

      if (request.type === 'restart') {
        const newRun = await playthroughsApi.start(run.storyId, request.clientRequestId);

        pendingRequest.current = null;
        setRetryAction(null);

        navigate(`/read/${encodeURIComponent(newRun.id)}`, { replace: true });
      } else {
        const travelTime = prefersReducedMotion() ? 0 : TRAVEL_MS;
        if (request.type === 'choice') {
          setTravel({ direction, choiceId: request.choiceId });
          playChoice();
        }
        const travelled = new Promise((resolve) => setTimeout(resolve, travelTime));

        const nextRun = await playthroughsApi.choose(playthroughId, {
          choiceId: request.choiceId,
          expectedStep: request.expectedStep,
          clientRequestId: request.clientRequestId,
        });

        await travelled;

        pendingRequest.current = null;
        setRetryAction(null);
        setTravel(null);
        setUpdatedRun(nextRun);

        requestAnimationFrame(() => {
          chapterHeading.current?.focus({ preventScroll: true });
        });
      }
    } catch (error) {
      setTravel(null);

      if (error.status === 404) {
        pendingRequest.current = null;
        setUnavailable(true);
      } else if (error.status === 409) {
        reloadProgress();
        setRequestError(
          'Your reading progress has changed. The latest saved progress is being loaded.',
        );
      } else {
        setRetryAction(type);
        setRequestError(error.message || 'Your request could not be completed. Please try again.');
      }
    } finally {
      actionLock.current = false;
      setPending(false);
    }
  }

  // The player keeps one stable callback, so its decision timer is not reset on every render.
  const latestSubmit = useRef(submitAction);
  useEffect(() => {
    latestSubmit.current = submitAction;
  });
  const choose = useCallback(
    (choiceId, direction) => latestSubmit.current('choice', choiceId, direction),
    [],
  );

  function toggleTimer() {
    setTimerOn((current) => {
      localStorage.setItem(TIMER_KEY, current ? 'off' : 'on');
      return !current;
    });
  }

  if (unavailable || runQuery.error?.status === 404) {
    return (
      <EmptyState
        title={t('Story unavailable')}
        description={t('This reading journey is no longer available.')}
        action={<ButtonLink to="/stories">{t('Explore stories')}</ButtonLink>}
      />
    );
  }

  if (runQuery.loading && !updatedRun) {
    return <LoadingState message={t('Loading your reading journey...')} />;
  }

  if (runQuery.error && !updatedRun) {
    return (
      <ErrorState
        title={t('Unable to load your journey')}
        message={runQuery.error.message}
        onRetry={reloadProgress}
      />
    );
  }

  if (!run) {
    return (
      <EmptyState
        title={t('Reading journey not found')}
        description={t('Your saved progress could not be loaded.')}
        action={<ButtonLink to="/stories">{t('Explore stories')}</ButtonLink>}
      />
    );
  }

  const chapter = run.currentChapter;
  const completed = run.status === 'completed';

  const choices = [...(run.choices || [])].sort((a, b) => a.position - b.position);

  const history = [...(run.history || [])].sort((a, b) => a.step - b.step);

  const storyPath = `/stories/${encodeURIComponent(run.storyId)}`;
  const locked = pending || Boolean(retryAction) || Boolean(travel);

  const lastShare = mapQuery.data?.edges.find(
    (edge) => edge.id === history.at(-1)?.choiceId,
  )?.share;

  return (
    <div className="immersive" data-scene={scene} style={{ '--tension': completed ? 0 : tension }}>
      <div className="immersive-stage">
        <CinematicScene
          scene={scene}
          seed={chapter.id}
          look={look}
          moment={moment}
          story={told}
          tension={completed ? 0 : tension}
          travel={travel?.direction}
        />
      </div>
      <div className="immersive-shade" aria-hidden="true" />
      <div className="immersive-dread" aria-hidden="true" />
      <div className="cine-letterbox cine-letterbox-top" aria-hidden="true" />
      <div className="cine-letterbox cine-letterbox-bottom" aria-hidden="true" />

      {scared && <div className="immersive-scare" aria-hidden="true" />}

      <div className={`immersive-ui ${travel ? 'is-traveling' : ''}`}>
        <header className="immersive-bar">
          <Link to={storyPath} className="immersive-link">
            ← {t('Back to story')}
          </Link>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <span role="status" className="immersive-pill max-sm:sr-only">
              {pending
                ? t('Saving progress...')
                : retryAction
                  ? t('Request pending')
                  : completed
                    ? t('Journey completed')
                    : t('Progress saved')}
            </span>

            {playable && (
              <span
                className="immersive-pill gap-1.5"
                role="img"
                title={t('Each candle gives you more time to decide')}
                aria-label={t('{count} candles left', { count: game.candles })}
              >
                {Array.from({ length: MAX_CANDLES }, (_, index) => (
                  <span key={index} className={`candle ${index < game.candles ? 'is-lit' : ''}`} />
                ))}
              </span>
            )}

            <span
              className="immersive-pill"
              role="img"
              title={t('Echo shards collected')}
              aria-label={t('{count} echo shards collected', { count: game.shards.length })}
            >
              ✦ {game.shards.length}
            </span>

            <details className="immersive-history">
              <summary className="immersive-pill cursor-pointer">
                {t('Choices made: {count}', { count: history.length })}
              </summary>
              <div className="immersive-popover">
                <p className="font-serif text-lg font-semibold">{t('Choice history')}</p>
                {history.length === 0 ? (
                  <p className="mt-2 text-sm text-white/70">{t('Your journey has just begun.')}</p>
                ) : (
                  <ol className="mt-3 space-y-2">
                    {history.map((entry) => (
                      <li key={entry.step} className="flex items-center gap-3 text-sm">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/15 font-semibold">
                          {entry.step}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-semibold">
                            {t('Choice {step}', { step: entry.step })}
                          </span>
                          <span className="block text-white/65">
                            {new Date(entry.selectedAt).toLocaleString(locale)}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </details>

            {mapQuery.data && (
              <button
                type="button"
                className="immersive-pill"
                disabled={locked}
                onClick={() => setMapOpen(true)}
              >
                <span aria-hidden="true">✧</span>
                <span className="max-sm:sr-only">&nbsp;{t('Fate map')}</span>
              </button>
            )}

            {!completed && (
              <button
                type="button"
                className="immersive-pill"
                disabled={locked}
                onClick={() => setConfirmOpen(true)}
              >
                <span aria-hidden="true" className="sm:hidden">
                  ↻
                </span>
                <span className="max-sm:sr-only">{t('Restart story')}</span>
              </button>
            )}

            {!completed && (
              <button
                type="button"
                className="immersive-pill"
                aria-pressed={timerOn}
                onClick={toggleTimer}
              >
                <span aria-hidden="true" className={timerOn ? '' : 'opacity-40'}>
                  ⏱
                </span>
                <span className="max-sm:sr-only">
                  &nbsp;{timerOn ? t('Choice timer: on') : t('Choice timer: off')}
                </span>
              </button>
            )}

            {soundSupported && (
              <button
                type="button"
                className="immersive-pill"
                aria-pressed={soundOn}
                onClick={toggleSound}
              >
                <span aria-hidden="true">{soundOn ? '🔊' : '🔇'}</span>
                <span className="max-sm:sr-only">
                  &nbsp;{soundOn ? t('Sound: on') : t('Sound: off')}
                </span>
              </button>
            )}

            {fullscreenSupported && (
              <button
                type="button"
                className="immersive-pill max-sm:hidden"
                onClick={toggleFullscreen}
              >
                {isFullscreen ? t('Exit full screen') : t('Full screen')}
              </button>
            )}

            <LanguageSwitcher className="border-white/30" />
          </div>
        </header>

        {typeof lastShare === 'number' && !travel && (
          <p key={chapter.id} className="share-note" role="status">
            {t('{percent}% of readers chose this path.', { percent: lastShare })}
          </p>
        )}

        <ChapterPlayer
          key={chapter.id}
          title={tc(chapter.title)}
          transition={transitionFor(history.at(-1)?.choiceId, language)}
          memory={memoryFor(
            chapter.id,
            history.map((entry) => entry.choiceId),
            language,
          )}
          body={tc(chapter.body)}
          eyebrow={
            completed
              ? t('Your ending')
              : t('Reading journey · Step {step}', { step: run.step + 1 })
          }
          choices={choices.map((choice) => ({ id: choice.id, label: tc(choice.label) }))}
          completed={completed}
          locked={locked}
          travel={travel}
          timerOn={timerOn}
          paused={confirmOpen || mapOpen || pending || Boolean(retryAction)}
          headingRef={chapterHeading}
          onChoose={choose}
          onSuspense={setSuspense}
          onTimeUp={onTimeUp}
          onCue={onCue}
          challenge={challenge}
          onChallengeResult={onChallengeResult}
          onChallengeResolve={onChallengeResolve}
          decisionMs={playable ? decisionTime(game.candles) : undefined}
          shard={
            game.shards.includes(chapter.id) ? null : (
              <button
                type="button"
                className="echo-shard"
                style={shardSpot(chapter.id)}
                aria-label={t('Collect the echo shard')}
                onClick={() => {
                  collect(chapter.id);
                  playCollect();
                }}
              >
                ✦
              </button>
            )
          }
          notice={
            requestError || retryAction ? (
              <>
                {requestError && <Alert variant="error">{t(requestError)}</Alert>}

                {retryAction && (
                  <div className="immersive-panel space-y-3">
                    <p className="font-semibold">{t('Your last request needs attention.')}</p>
                    <p className="text-sm text-white/70">
                      {t(
                        'Retrying will use the same request identifier to avoid duplicate progress.',
                      )}
                    </p>
                    <Button disabled={pending} onClick={() => submitAction(retryAction)}>
                      {pending ? t('Retrying...') : t('Retry request')}
                    </Button>
                  </div>
                )}
              </>
            ) : null
          }
          ending={
            <div className="immersive-panel fade-up mx-auto max-h-[70vh] max-w-3xl space-y-5 overflow-y-auto text-center">
              <div>
                <p className="eyebrow">{t('Journey complete')}</p>
                <h2 className="mt-2 font-serif text-4xl font-bold">{t('The End')}</h2>
                <p className="mt-2 text-white/75">
                  {t('You reached an ending after making {count} choices.', { count: run.step })}
                </p>
              </div>

              <dl className="grid grid-cols-3 gap-3">
                {[
                  playable && [t('Candles left'), `${game.candles}/${MAX_CANDLES}`],
                  [t('Echo shards'), `${game.shards.length}/${run.step}`],
                  storyQuery.data && [
                    t('Endings found'),
                    `${foundEndings.length}/${storyQuery.data.endingCount}`,
                  ],
                ]
                  .filter(Boolean)
                  .map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-white/10 p-3">
                      <dt className="text-xs text-white/70">{label}</dt>
                      <dd className="mt-1 font-serif text-2xl font-bold">{value}</dd>
                    </div>
                  ))}
              </dl>
              {playable && <p className="font-serif text-xl text-[#f3d9a4]">{t(rankFor(game))}</p>}

              {mapQuery.data && <FateMap map={mapQuery.data} />}

              {run.continuation && (
                <div className="rounded-2xl border border-amber/50 bg-white/5 p-5 text-left">
                  <p className="eyebrow">{t('This ending is only a beginning')}</p>
                  <h3 className="mt-2 font-serif text-2xl font-bold">
                    {t('Write what happens next')}
                  </h3>
                  <p className="mt-2 text-white/75">
                    {t(
                      'Other readers have kept this story going in "{title}". Read their paths, then add your own choice for the next reader.',
                      { title: tc(run.continuation.title) },
                    )}
                  </p>
                  <ButtonLink
                    className="mt-4"
                    to={`/community/${encodeURIComponent(run.continuation.communityStoryId)}`}
                  >
                    {t('Continue the story')}
                  </ButtonLink>
                </div>
              )}

              <div className="flex flex-wrap justify-center gap-3">
                <Button disabled={locked} onClick={() => setConfirmOpen(true)}>
                  {t('Read again')}
                </Button>
                <ButtonLink to="/stories">{t('Explore more stories')}</ButtonLink>
              </div>
            </div>
          }
        />
      </div>

      <ModalDialog
        open={mapOpen}
        className="fate-dialog"
        label={t('Fate map')}
        onClose={() => setMapOpen(false)}
      >
        <div className="fate-dialog-body">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-serif text-2xl font-bold">{t('Fate map')}</h2>
            <button
              type="button"
              className="immersive-pill shrink-0 whitespace-nowrap"
              onClick={() => setMapOpen(false)}
            >
              {t('Back to the scene')}
            </button>
          </div>
          {mapQuery.data && <FateMap map={mapQuery.data} />}
        </div>
      </ModalDialog>

      <ConfirmDialog
        open={confirmOpen}
        title={t('Start a new journey?')}
        description={t(
          'Your current playthrough will remain saved. A new playthrough will begin from the first chapter.',
        )}
        confirmLabel={t('Restart story')}
        variant="primary"
        pending={pending}
        onConfirm={() => submitAction('restart')}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export function ReaderPage() {
  const { playthroughId } = useParams();

  return (
    <div className="page-width py-8 sm:py-12">
      <ReaderContent key={playthroughId} playthroughId={playthroughId} />
    </div>
  );
}
