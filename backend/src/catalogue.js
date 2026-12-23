export const genres = [
  { key: 'fantasy', label: 'Fantasy' },
  { key: 'mystery', label: 'Mystery' },
  { key: 'science-fiction', label: 'Science fiction' },
  { key: 'adventure', label: 'Adventure' },
  { key: 'slice-of-life', label: 'Slice of life' },
];

const attribution = 'Original StoryFork artwork, rendered from its own scenes.';

export const covers = [
  {
    key: 'midnight-station',
    label: 'Midnight Station',
    url: '/covers/midnight-station.jpg',
    attribution,
  },
  { key: 'paper-forest', label: 'The Paper Forest', url: '/covers/paper-forest.jpg', attribution },
  { key: 'distant-orbit', label: 'Distant Orbit', url: '/covers/distant-orbit.jpg', attribution },
  { key: 'paper-wolf', label: 'The Paper Wolf', url: '/covers/paper-wolf.jpg', attribution },
  { key: 'dusk-village', label: 'Village at Dusk', url: '/covers/dusk-village.jpg', attribution },
  { key: 'lighthouse', label: 'The Lighthouse', url: '/covers/lighthouse.jpg', attribution },
  { key: 'clock-tower', label: 'The Clock Tower', url: '/covers/clock-tower.jpg', attribution },
  { key: 'river-of-ink', label: 'The River of Ink', url: '/covers/river-of-ink.jpg', attribution },
  { key: 'open-book', label: 'The Open Book', url: '/covers/open-book.jpg', attribution },
  { key: 'quiet-dawn', label: 'Quiet Dawn', url: '/covers/quiet-dawn.jpg', attribution },
  {
    key: 'silent-corridor',
    label: 'The Silent Corridor',
    url: '/covers/silent-corridor.jpg',
    attribution,
  },
  { key: 'yellow-ship', label: 'The Yellow Ship', url: '/covers/yellow-ship.jpg', attribution },
  { key: 'lit-courtyard', label: 'Lit Courtyard', url: '/covers/lit-courtyard.jpg', attribution },
  {
    key: 'lamplight-room',
    label: 'Room by Lamplight',
    url: '/covers/lamplight-room.jpg',
    attribution,
  },
];

export function isGenre(key) {
  return genres.some((genre) => genre.key === key);
}

export function isCoverKey(key) {
  return key === null || covers.some((cover) => cover.key === key);
}
