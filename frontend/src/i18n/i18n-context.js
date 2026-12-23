import { createContext, useContext } from 'react';
import { getLanguage, getLocale, translate, translateContent } from './translate.js';

export const LANGUAGES = [
  { code: 'tr', label: 'TR', name: 'Türkçe' },
  { code: 'en', label: 'EN', name: 'English' },
];

export const I18nContext = createContext({
  language: getLanguage(),
  locale: getLocale(),
  setLanguage: () => {},
  t: translate,
  tc: translateContent,
});

export function useI18n() {
  return useContext(I18nContext);
}
