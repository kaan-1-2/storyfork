import { useEffect, useRef, useState } from 'react';

import { hasCinematicScene, openStage, supportsCinematics } from './gl/runtime.js';
import { StoryScene } from './story-scene.jsx';

// The realistic, animated backdrop of the reader. It stays mounted while the story moves on:
// a new `scene` or `seed` (one per chapter) carries the camera into the next place, and
// `travel` ('left', 'right', 'forward') leans it toward the path that the reader has chosen.
// `story` (0..1) tells how much of the chapter has been read; many scenes unfold with it.
// `look` sets its light and air, and each new `moment` object makes something happen in it.
// Devices without WebGL 2 or a graphics card see the illustrated scene instead.
export function CinematicScene({
  scene,
  seed = '',
  look = null,
  moment = null,
  tension = 0,
  story = 1,
  travel = null,
}) {
  const container = useRef(null);
  const stage = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(() => !supportsCinematics());
  const drawable = !failed && hasCinematicScene(scene);

  useEffect(() => {
    if (!drawable) return undefined;
    const opened = openStage(container.current, {
      still: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
      onReady: () => setReady(true),
      onError: (error) => {
        setFailed(true);
        console.warn('Cinematic scene unavailable, showing the illustration.', error);
      },
    });
    stage.current = opened;
    return () => {
      stage.current = null;
      opened.close();
    };
  }, [drawable]);

  useEffect(() => {
    stage.current?.setTension(tension);
  }, [drawable, tension]);

  useEffect(() => {
    stage.current?.setStory(story);
  }, [drawable, story]);

  useEffect(() => {
    stage.current?.show(scene, seed, look);
  }, [drawable, look, scene, seed]);

  useEffect(() => {
    if (moment?.kind) stage.current?.play(moment.kind);
  }, [drawable, moment]);

  useEffect(() => {
    stage.current?.travel(travel);
  }, [drawable, travel]);

  if (!drawable) {
    return (
      <div
        key={`${scene}-${seed}`}
        className={`scene-fallback ${travel ? `travel-${travel}` : 'arrive-fade'}`}
      >
        <StoryScene scene={scene} className="scene-full" />
      </div>
    );
  }

  return (
    <div ref={container} className={`cinematic ${ready ? 'is-ready' : ''}`} aria-hidden="true" />
  );
}
