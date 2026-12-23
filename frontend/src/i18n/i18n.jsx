import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getLanguage,
  getLocale,
  loadContent,
  setCurrentLanguage,
  translate,
  translateContent,
} from './translate.js';
import { I18nContext, LANGUAGES, useI18n } from './i18n-context.js';

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(getLanguage);

  const setLanguage = useCallback(async (next) => {
    if (next !== 'tr' && next !== 'en') {
      return;
    }

    await loadContent(next);
    setCurrentLanguage(next);
    setLanguageState(next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = translate('StoryFork — Every choice opens a story', undefined, language);
  }, [language]);

  const value = useMemo(
    () => ({
      language,
      locale: getLocale(language),
      setLanguage,
      t: (text, values) => translate(text, values, language),
      tc: (text) => translateContent(text, language),
    }),
    [language, setLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function LanguageSwitcher({ className = '' }) {
  const { language, setLanguage, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t('Language')}
      className={`inline-flex overflow-hidden rounded-lg border border-muted text-sm font-semibold ${className}`}
    >
      {LANGUAGES.map((option) => {
        const active = option.code === language;

        return (
          <button
            key={option.code}
            type="button"
            lang={option.code}
            aria-pressed={active}
            title={option.name}
            onClick={() => setLanguage(option.code)}
            className={`min-h-11 px-3 ${active ? 'bg-plum text-paper' : 'bg-paper text-plum hover:bg-lilac'}`}
          >
            <span aria-hidden="true">{option.label}</span>
            <span className="sr-only">{option.name}</span>
          </button>
        );
      })}
    </div>
  );
}
