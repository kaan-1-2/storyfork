import { useEffect, useRef, useState } from 'react';

import { hasCinematicScene, playScene, supportsCinematics } from './gl/runtime.js';
import { StoryScene } from './story-scene.jsx';

// The realistic, animated backdrop of the reader. It fades in from black as soon as its
// first frame is drawn; devices without WebGL 2 see the illustrated scene instead.
export function CinematicScene({ scene, tension = 0 }) {
  const container = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(() => !supportsCinematics() || !hasCinematicScene(scene));

  useEffect(() => {
    if (failed) return undefined;
    return playScene(container.current, scene, {
      tension,
      still: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
      onReady: () => setReady(true),
      onError: (error) => {
        setFailed(true);
        console.warn('Cinematic scene unavailable, showing the illustration.', error);
      },
    });
  }, [failed, scene, tension]);

  if (failed) return <StoryScene scene={scene} className="scene-full" />;

  return (
    <div ref={container} className={`cinematic ${ready ? 'is-ready' : ''}`} aria-hidden="true" />
  );
}
