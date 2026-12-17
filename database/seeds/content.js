export const demoIds = {
  admin: '10000000-0000-4000-8000-000000000001',
  memberA: '10000000-0000-4000-8000-000000000002',
  memberB: '10000000-0000-4000-8000-000000000003',
  publishedStory: '20000000-0000-4000-8000-000000000001',
  draftStory: '20000000-0000-4000-8000-000000000002',
  stationOpening: '50000000-0000-4000-8000-000000000001',
  forestOpening: '50000000-0000-4000-8000-000000000002',
};

export const chapters = [
  {
    id: '30000000-0000-4000-8000-000000000001',
    title: 'The Bell at Dusk',
    body: 'The village bell rings only when someone is lost. Tonight it rings for you. At the crossroads, a lantern points toward the paper forest while a silver staircase climbs the abandoned watchtower. Your grandmother left a single instruction: return before the last echo fades.',
    isEnding: false,
  },
  {
    id: '30000000-0000-4000-8000-000000000002',
    title: 'A Forest of Letters',
    body: 'Every leaf in the forest is a letter that was never sent. You find one addressed to your grandmother, promising that the missing villagers are safe beyond the river. A boat made of folded pages waits at the bank, its little lantern still burning.',
    isEnding: false,
  },
  {
    id: '30000000-0000-4000-8000-000000000003',
    title: 'The Clock Keeper',
    body: 'At the top of the watchtower, a clock keeper is gathering the last echoes in glass jars. He offers you a jar containing the village bell. If you open it above the square, everyone who has lost their way will hear the road home.',
    isEnding: false,
  },
  {
    id: '30000000-0000-4000-8000-000000000004',
    title: 'Letters Delivered',
    body: 'You guide the paper boat across the river and discover the villagers reading beneath a thousand lanterns. Together you carry the undelivered letters home. By dawn, every window holds a message, and the village bell finally falls quiet. You found the path through remembering.',
    isEnding: true,
  },
  {
    id: '30000000-0000-4000-8000-000000000005',
    title: 'The Last Echo',
    body: 'You open the glass jar above the square. A warm note travels through the hills, and distant lanterns turn toward the village. One by one, the missing people return. The clock keeper gives you his empty jar: there will always be another person who needs a way home.',
    isEnding: true,
  },
];

export const choices = [
  {
    id: '40000000-0000-4000-8000-000000000001',
    source: 0,
    target: 1,
    label: 'Follow the lantern into the paper forest',
    position: 1,
  },
  {
    id: '40000000-0000-4000-8000-000000000002',
    source: 0,
    target: 2,
    label: 'Climb the watchtower staircase',
    position: 2,
  },
  {
    id: '40000000-0000-4000-8000-000000000003',
    source: 1,
    target: 3,
    label: 'Cross the river in the paper boat',
    position: 1,
  },
  {
    id: '40000000-0000-4000-8000-000000000004',
    source: 2,
    target: 4,
    label: 'Carry the captured echo to the square',
    position: 1,
  },
];

export const openings = [
  {
    id: demoIds.stationOpening,
    title: 'The Last Train at 03:17',
    description:
      'All the clocks in town have stopped, except the one above an empty railway platform. Continue the mystery together.',
    genre: 'mystery',
    coverKey: 'midnight-station',
    body: 'At 03:17, every clock in town stopped. Only the station clock kept moving. I followed its ticking to a platform that had been closed for twenty years. On the bench lay a ticket bearing my name, and the departure board showed a destination I had only seen in dreams.',
  },
  {
    id: demoIds.forestOpening,
    title: 'The Map That Remembered',
    description:
      'A secondhand map redraws itself whenever someone tells it a forgotten memory. Decide where it leads next.',
    genre: 'fantasy',
    coverKey: 'paper-forest',
    body: 'The bookseller insisted the map was blank when she wrapped it. At home, I remembered the path to my childhood treehouse, and a thin green line appeared across the paper. Beneath it, in handwriting I almost recognized, someone had written: thank you for bringing the first road back.',
  },
];

export const parts = [
  {
    id: '60000000-0000-4000-8000-000000000001',
    starterId: demoIds.stationOpening,
    parentId: null,
    authorId: demoIds.memberA,
    depth: 1,
    isEnding: false,
    title: 'A Name on the Ticket',
    body: 'The ticket was warm, as though someone had just printed it. Under my name was a date twenty years in the past. I turned it over and found a message from my older sister: if the train arrives, ask the conductor what he has forgotten.',
  },
  {
    id: '60000000-0000-4000-8000-000000000002',
    starterId: demoIds.stationOpening,
    parentId: '60000000-0000-4000-8000-000000000001',
    authorId: demoIds.memberB,
    depth: 2,
    isEnding: false,
    title: 'The Conductor Without a Watch',
    body: 'The train arrived without a sound. Its conductor carried an empty watch chain and looked relieved when I asked the question. He had forgotten the name of his hometown. Until somebody remembered it, he said, the train could never make its final stop.',
  },
  {
    id: '60000000-0000-4000-8000-000000000003',
    starterId: demoIds.stationOpening,
    parentId: '60000000-0000-4000-8000-000000000002',
    authorId: demoIds.memberA,
    depth: 3,
    isEnding: true,
    title: 'A Station Called Home',
    body: 'I read the tiny station name printed on the ticket aloud. The conductor smiled, and the carriage windows filled with sunrise. When I stepped back onto the platform, every clock in town began moving. My sister was waiting on the bench with two cups of tea.',
  },
  {
    id: '60000000-0000-4000-8000-000000000004',
    starterId: demoIds.stationOpening,
    parentId: null,
    authorId: demoIds.memberB,
    depth: 1,
    isEnding: true,
    title: 'Let the Train Pass',
    body: 'I left the ticket on the bench and stepped away from the platform edge. Some journeys, I decided, belonged to the person I used to be. As the empty train passed, the station clock stopped ticking, and my phone lit up with a call from home.',
  },
  {
    id: '60000000-0000-4000-8000-000000000005',
    starterId: demoIds.forestOpening,
    parentId: null,
    authorId: demoIds.memberA,
    depth: 1,
    isEnding: false,
    title: 'The Missing Footbridge',
    body: 'I remembered a footbridge that had washed away the summer I turned ten. A blue stream appeared on the map, followed by a careful little bridge. Then I heard running water beneath my bedroom door, and realized that the map might be restoring more than ink.',
  },
];
