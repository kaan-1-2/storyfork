import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './app.jsx';
import { I18nProvider } from './i18n/i18n.jsx';
import { getLanguage, loadContent } from './i18n/translate.js';
import { applyTheme, readTheme } from './theme/themes.js';
import './styles.css';

applyTheme(readTheme());

await loadContent(getLanguage());

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </React.StrictMode>,
);
