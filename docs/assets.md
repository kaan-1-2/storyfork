# Bundled Assets

The reading scenes in `frontend/src/components/scenes/gl/scenes/` (village, forest, wolf, clock tower, station, lighthouse, river, space and others) are original work written in code for StoryFork. Each one is a WebGL2 fragment shader that the browser draws live, so there are no video or 3D model files. `scene-picker.js` and `bundled-scenes.js` choose a scene from a chapter's title, opening text, or genre. The older inline SVG scenes remain as a fallback for browsers without WebGL2. Readers who prefer reduced motion see a still frame of each scene.

The JPG covers in `frontend/public/covers/` are still frames rendered from those same scenes. The three SVG covers next to them are earlier vector artwork for StoryFork and are no longer offered in the catalogue. The API catalogue supplies attribution and same-origin URLs, and no external asset service is required.

All sound is synthesised in the browser with the Web Audio API (`frontend/src/features/reader/soundscape.js`); the project contains no audio files.

The interface uses system fonts (Segoe UI/system sans-serif and Georgia/Times New Roman serif fallbacks). No remote fonts, stock photographs, or third-party character images are included.
