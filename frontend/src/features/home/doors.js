// The bundled stories, offered as doors on the landing page. Each line is the
// moment the story begins, and each scene is the place the reader steps into.
export const DOORS = [
  {
    storyId: '20000000-0000-4000-8000-000000000001',
    title: 'The Bell at Dusk',
    scene: 'village',
    cover: 'dusk-village',
    teaser: 'Your brother is missing',
    line: 'The village bell is ringing for your little brother, and something is calling you in your own voice.',
  },
  {
    storyId: '20000000-0000-4000-8000-000000000003',
    title: 'Lever Nineteen',
    scene: 'station',
    cover: 'midnight-station',
    teaser: 'The dead train is back',
    line: 'The train that killed your mother twenty years ago is running again tonight. Your father is driving it.',
  },
  {
    storyId: '20000000-0000-4000-8000-000000000004',
    title: 'Eleven Minutes of Dark',
    scene: 'lighthouse',
    cover: 'lighthouse',
    teaser: 'Something circles the island',
    line: 'Nineteen people drowned on your watch. Tonight the sea has come back to ask why.',
  },
  {
    storyId: '20000000-0000-4000-8000-000000000005',
    title: 'The Fifteenth Waking',
    scene: 'corridor',
    cover: 'silent-corridor',
    teaser: 'Who is knocking out there?',
    line: 'Your coffee is still warm, and you have been asleep for sixty-one years. Something is knocking on the outside of the ship.',
  },
  {
    storyId: '20000000-0000-4000-8000-000000000006',
    title: 'Three Flashes',
    scene: 'courtyard',
    cover: 'lit-courtyard',
    teaser: 'That flat has been empty for years',
    line: 'In the flat that has been empty since 1994, a light goes on and off three times. Then it waits for your answer.',
  },
];

export function storyEntryPath(storyId) {
  return `/enter/${encodeURIComponent(storyId)}`;
}

// Where "enter" leads: back into an open journey, or to the story page when the reader has
// already finished and should choose between the ending and a new start. Null means begin.
export function savedEntryPath(storyId, progress) {
  if (!progress) return null;
  if (progress.status === 'completed') return `/stories/${encodeURIComponent(storyId)}`;
  return `/read/${encodeURIComponent(progress.playthroughId)}`;
}
