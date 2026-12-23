import { useCallback, useEffect, useRef, useState } from 'react';

import { createSoundscape } from './soundscape.js';

const SOUND_KEY = 'storyfork.sound';
const GESTURES = ['pointerdown', 'keydown'];

// Connects the reader to the synthesised soundtrack. When the browser has no Web Audio,
// everything here quietly does nothing.
export function useSoundscape({ scene, chapterId, tension, completed }) {
  const engine = useRef(null);
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem(SOUND_KEY) !== 'off');
  const supported = Boolean(window.AudioContext);

  useEffect(() => {
    if (!window.AudioContext) return undefined;
    const sound = createSoundscape(window.AudioContext);
    engine.current = sound;

    const onVisibility = () => (document.hidden ? sound.suspend() : sound.resume());
    GESTURES.forEach((name) => window.addEventListener(name, sound.resume));
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      GESTURES.forEach((name) => window.removeEventListener(name, sound.resume));
      document.removeEventListener('visibilitychange', onVisibility);
      sound.destroy();
      engine.current = null;
    };
  }, []);

  useEffect(() => {
    engine.current?.setEnabled(soundOn);
  }, [soundOn]);

  // A new chapter changes the ambience and tolls the bell once.
  useEffect(() => {
    if (!chapterId) return;
    engine.current?.setScene(scene, tension);
    if (completed) engine.current?.ending();
    else engine.current?.bell();
  }, [chapterId, completed, scene, tension]);

  const toggleSound = useCallback(() => {
    setSoundOn((current) => {
      localStorage.setItem(SOUND_KEY, current ? 'off' : 'on');
      return !current;
    });
  }, []);

  const playChoice = useCallback(() => engine.current?.choose(), []);

  const playCollect = useCallback(() => engine.current?.collect(), []);
  const playScare = useCallback(() => engine.current?.scare(), []);

  // The pulse follows the sentence on screen, and its moment is heard as well as seen.
  const setMood = useCallback((mood) => engine.current?.setMood(mood), []);

  // The heartbeat lasts as long as the decision; 0 stops it.
  const setSuspense = useCallback((duration) => {
    if (duration) engine.current?.startHeartbeat(duration);
    else engine.current?.stopHeartbeat();
  }, []);

  return {
    soundOn,
    soundSupported: supported,
    toggleSound,
    playChoice,
    playCollect,
    playScare,
    setSuspense,
    setMood,
  };
}
