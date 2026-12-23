import { useCallback, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { personalAreaApi } from '../api/personal-area.js';
import { playthroughsApi } from '../api/playthroughs.js';
import { CinematicScene } from '../components/scenes/cinematic-scene.jsx';
import { ButtonLink, ErrorState, LoadingState } from '../components/ui.jsx';
import { DOORS, savedEntryPath } from '../features/home/doors.js';
import { findSavedEntry } from '../features/personal/personal-state.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { useI18n } from '../i18n/i18n-context.js';

// Steps straight into a story: resumes the open journey or begins a new one.
function EnterStory({ storyId }) {
  const { t } = useI18n();
  // One ID for this visit, so a repeated request can never begin a second journey.
  const [requestId] = useState(() => crypto.randomUUID());
  const entry = useApiQuery(
    useCallback(
      async (signal) => {
        const progress = await findSavedEntry(personalAreaApi, 'progress', storyId, signal);
        const saved = savedEntryPath(storyId, progress);
        if (saved) return saved;
        signal.throwIfAborted();
        const run = await playthroughsApi.start(storyId, requestId);
        return `/read/${encodeURIComponent(run.id)}`;
      },
      [storyId, requestId],
    ),
  );
  const scene = DOORS.find((door) => door.storyId === storyId)?.scene ?? 'book';

  if (entry.data) return <Navigate to={entry.data} replace />;

  return (
    <>
      <div className="hero-stage" aria-hidden="true">
        <CinematicScene scene={scene} tension={0.7} />
      </div>
      <section className="page-width hero">
        {entry.error ? (
          <div className="max-w-xl space-y-4">
            <ErrorState
              title={t('This door would not open')}
              message={entry.error.message}
              onRetry={entry.retry}
            />
            <ButtonLink to="/stories" variant="secondary">
              {t('View all stories')}
            </ButtonLink>
          </div>
        ) : (
          <LoadingState message={t('The door is opening...')} />
        )}
      </section>
    </>
  );
}

export function EnterStoryPage() {
  const { storyId } = useParams();
  return <EnterStory key={storyId} storyId={storyId.toLowerCase()} />;
}
