import { useId } from 'react';

import { useI18n } from '../../i18n/i18n-context.js';
import { SceneArt } from './scene-art.jsx';
import { SCENE_META } from './scene-picker.js';

// An illustrated, gently animated scene with optional text laid over its lower edge.
// Animations stop when the reader prefers reduced motion.
export function StoryScene({ scene, className = '', children }) {
  const { t } = useI18n();
  const id = `scene${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const meta = SCENE_META[scene] ?? SCENE_META.book;

  return (
    <figure className={`scene scene-mood-${meta.mood} ${className}`}>
      <svg
        className="scene-art"
        viewBox="0 0 1200 480"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={t(meta.label)}
      >
        <SceneArt scene={scene} id={id} />
      </svg>
      {children && <figcaption className="scene-caption">{children}</figcaption>}
    </figure>
  );
}
