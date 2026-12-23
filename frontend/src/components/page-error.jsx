import { useI18n } from '../i18n/i18n-context.js';
import { Alert, Button } from './ui.jsx';

// Shown when a page cannot be downloaded or drawn, in place of a blank screen.
export function PageError() {
  const { t } = useI18n();
  return (
    <main className="page-width py-16">
      <Alert variant="error">{t('This page could not be opened. Reload it to try again.')}</Alert>
      <div className="mt-5">
        <Button onClick={() => window.location.reload()}>{t('Reload the page')}</Button>
      </div>
    </main>
  );
}
