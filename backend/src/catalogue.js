export const genres = [
  { key: 'fantasy', label: 'Fantasy' },
  { key: 'mystery', label: 'Mystery' },
  { key: 'science-fiction', label: 'Science fiction' },
  { key: 'adventure', label: 'Adventure' },
  { key: 'slice-of-life', label: 'Slice of life' },
];

export const covers = [
  {
    key: 'midnight-station',
    label: 'Midnight Station',
    url: '/covers/midnight-station.svg',
    attribution: 'Original StoryFork vector artwork.',
  },
  {
    key: 'paper-forest',
    label: 'The Paper Forest',
    url: '/covers/paper-forest.svg',
    attribution: 'Original StoryFork vector artwork.',
  },
  {
    key: 'distant-orbit',
    label: 'Distant Orbit',
    url: '/covers/distant-orbit.svg',
    attribution: 'Original StoryFork vector artwork.',
  },
];

export function isGenre(key) {
  return genres.some((genre) => genre.key === key);
}

export function isCoverKey(key) {
  return key === null || covers.some((cover) => cover.key === key);
}
