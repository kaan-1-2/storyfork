// The three bundled stories, offered as doors on the landing page. Each line is the
// moment the story begins, and each scene is the place the reader steps into.
export const DOORS = [
  {
    storyId: '20000000-0000-4000-8000-000000000001',
    title: 'The Bell at Dusk',
    scene: 'village',
    teaser: 'Your brother is missing',
    line: 'The village bell is ringing for your little brother, and something is calling you in your own voice.',
  },
  {
    storyId: '20000000-0000-4000-8000-000000000003',
    title: 'Lever Nineteen',
    scene: 'station',
    teaser: 'The dead train is back',
    line: 'The train that killed your mother twenty years ago is running again tonight. Your father is driving it.',
  },
  {
    storyId: '20000000-0000-4000-8000-000000000004',
    title: 'Eleven Minutes of Dark',
    scene: 'lighthouse',
    teaser: 'Something circles the island',
    line: 'Nineteen people drowned on your watch. Tonight the sea has come back to ask why.',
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
