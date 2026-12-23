// Short playable moments inside the bundled story. Texts are translation keys.
//   hold  - keep the button pressed without letting go
//   mash  - press again and again, faster than the bar drains
//   timing - press while the marker is inside the lit zone
//   light - sweep a lantern through the dark and find what is hidden

import { games } from './bundled-games.js';

export const BELL_STORY_ID = '20000000-0000-4000-8000-000000000001';

const RULES = {
  hold: { seconds: 11, goal: 3.6 },
  mash: { seconds: 9 },
  timing: { seconds: 16, goal: 3 },
  light: { seconds: 22, goal: 3 },
};

const BELL = {
  'The Boat That Knew Your Name': ['timing', 'Answer the knocking in its own rhythm'],
  'The Jar That Whispers': ['hold', 'Hold the freezing jar to your ear'],
  'The Voice in the Stones': ['mash', 'The rope is slipping. Hold on!'],
  'The Forest Holds Its Breath': ['hold', 'Hold your breath until it passes'],
  'One Step Too Many': ['light', 'Something is on the stairs. Find its eyes'],
  'What Breathes Under the Water': ['timing', 'Move only when the walls breathe out'],
  'The Face Behind the Clock': ['mash', 'Wind the clock before it wakes!'],
  'The Hall of Missing Faces': ['light', 'Search the portraits for the ones still alive'],
  'The Miller’s Youngest': ['hold', 'Cover her mouth. Not a sound'],
  'The Echo-Eater': ['hold', 'Do not scream'],
  'Do Not Look Back': ['mash', 'Run!'],
  'Between the Walls': ['hold', 'The hand is feeling for you. Do not move'],
  'The Thief of Your Face': ['mash', 'Hold on to your last memory!'],
  'The School of Silence': ['timing', 'Step only between two heartbeats'],
  'The Ones Who Chose Differently': ['light', 'Find the eyes that do not blink'],
  'The Bridge of Hands': ['mash', 'Tear your ankle free!'],
  'The Register of the Lost': ['light', 'Find the torn pages before the coats reach you'],
  'The Name Scratched Out': ['light', 'Bring the hidden letters into the light'],
  'Four Minutes': ['mash', 'Outrun the dark!'],
  'It Calls Your Name': ['mash', 'Fight your own feet!'],
  'The Edge of the Paper Forest': ['light', 'Find the letters of its name in the ash'],
  'The Tower Grows Teeth': ['timing', 'Climb between the bites'],
  'Down the Throat': ['hold', 'Hold the rope. Do not look up'],
};

const BY_STORY = { [BELL_STORY_ID]: BELL, ...games };

export function isGameStory(storyId) {
  return Object.hasOwn(BY_STORY, storyId);
}

export function challengeFor(storyId, title) {
  if (!isGameStory(storyId) || !Object.hasOwn(BY_STORY[storyId], title)) return null;
  const [type, prompt] = BY_STORY[storyId][title];
  return { type, prompt, ...RULES[type] };
}
