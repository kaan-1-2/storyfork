import { tr } from './tr.js';

// The bundled stories in Turkish are long, so only a reader who needs them downloads them.
let contentTr = {};

// English text is the translation key. A missing Turkish entry falls back to English,
// so an untranslated string never breaks the interface.
const STORAGE_KEY = 'storyfork.language';
const dictionaries = { tr };

function initialLanguage() {
  // Outside a browser (unit tests, tooling) keep the original English text.
  if (typeof window === 'undefined') {
    return 'en';
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);

    if (stored === 'tr' || stored === 'en') {
      return stored;
    }
  } catch {
    // Storage can be unavailable (private mode); fall back to the browser language.
  }

  return (window.navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

let currentLanguage = initialLanguage();

export function getLanguage() {
  return currentLanguage;
}

export function setCurrentLanguage(language) {
  currentLanguage = language;

  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Ignore storage failures; the choice still applies to this visit.
  }
}

export function getLocale(language = currentLanguage) {
  return language === 'tr' ? 'tr-TR' : 'en-US';
}

function interpolate(text, values) {
  if (!values) {
    return text;
  }

  return text.replace(/\{(\w+)\}/g, (match, name) =>
    Object.hasOwn(values, name) ? String(values[name]) : match,
  );
}

// Usable outside React (API errors, helper modules). Components should prefer useI18n()
// so they re-render when the language changes.
export function translate(text, values, language = currentLanguage) {
  if (typeof text !== 'string') {
    return text;
  }

  const dictionary = dictionaries[language];
  const translated = dictionary && Object.hasOwn(dictionary, text) ? dictionary[text] : text;

  return interpolate(translated, values);
}

export async function loadContent(language) {
  if (language !== 'tr' || Object.keys(contentTr).length > 0) return;

  try {
    const [bell, stories] = await Promise.all([
      import('./content-tr.js'),
      import('./stories-tr.js'),
    ]);
    contentTr = { ...bell.contentTr, ...stories.storiesTr };
  } catch {
    // Without the translation the stories can still be read in English.
  }
}

// Story content (titles, chapters, choices) from the bundled demo data has a Turkish
// version. Anything else, including stories members write, is shown exactly as written.
export function translateContent(text, language = currentLanguage) {
  if (typeof text !== 'string' || language !== 'tr') {
    return text;
  }

  return Object.hasOwn(contentTr, text) ? contentTr[text] : text;
}
