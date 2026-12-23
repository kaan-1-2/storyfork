// The looks of the site. The colours of each one live in styles.css under [data-theme].
export const THEMES = [
  { key: 'candle', label: 'Candlelight' },
  { key: 'deep', label: 'Deep sea' },
  { key: 'crimson', label: 'Red curtain' },
  { key: 'paper', label: 'Reading room' },
];

const STORAGE_KEY = 'storyfork.theme';

export function validTheme(key) {
  return THEMES.some((theme) => theme.key === key) ? key : THEMES[0].key;
}

export function readTheme() {
  try {
    return validTheme(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return THEMES[0].key;
  }
}

export function applyTheme(key) {
  document.documentElement.dataset.theme = validTheme(key);
}

export function saveTheme(key) {
  applyTheme(key);
  try {
    window.localStorage.setItem(STORAGE_KEY, validTheme(key));
  } catch {
    // Storage can be unavailable; the theme still holds for this visit.
  }
}
