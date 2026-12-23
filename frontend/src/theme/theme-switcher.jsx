import { useState } from 'react';

import { useI18n } from '../i18n/i18n-context.js';
import { readTheme, saveTheme, THEMES } from './themes.js';

export function ThemeSwitcher() {
  const { t } = useI18n();
  const [theme, setTheme] = useState(readTheme);

  return (
    <div role="group" aria-label={t('Theme')} className="theme-switcher">
      {THEMES.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === theme}
          title={t(label)}
          className={`theme-swatch theme-${key}`}
          onClick={() => {
            saveTheme(key);
            setTheme(key);
          }}
        >
          <span className="sr-only">{t(label)}</span>
        </button>
      ))}
    </div>
  );
}
