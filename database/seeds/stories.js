import { chapters, choices, demoIds } from './content.js';
import { nightTrain } from './stories/night-train.js';
import { drownedLight } from './stories/drowned-light.js';
import { fifteenthWaking } from './stories/fifteenth-waking.js';
import { threeFlashes } from './stories/three-flashes.js';

// Every published branching story that ships with StoryFork.
export const bundledStories = [
  {
    id: demoIds.publishedStory,
    authorId: demoIds.memberA,
    title: 'The Bell at Dusk',
    description:
      'Your little brother called you once, and you said "In a minute." Now the village bell is ringing for him, and something under the houses has learned to speak in your voice. Find Aras before the last echo fades. Sixty-one chapters, thirteen endings, and at least fifteen choices before you reach any of them. Put on your headphones, and do not answer if you hear yourself calling.',
    genre: 'fantasy',
    coverKey: 'paper-wolf',
    chapters,
    choices,
  },
  nightTrain,
  drownedLight,
  fifteenthWaking,
  threeFlashes,
];
