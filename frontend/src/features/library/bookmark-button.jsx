import { useState } from 'react';

import { personalApi } from '../../api/personal.js';
import { useAuth } from '../auth/auth-context.js';
import { Button } from '../../components/ui.jsx';
import { useI18n } from '../../i18n/i18n-context.js';

// Saves the reader's position in a community story (one bookmark per story).
export function BookmarkButton({ storyId, partId }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const [state, setState] = useState('idle');

  if (!user) return null;

  async function save() {
    setState('saving');

    try {
      await personalApi.setBookmark(storyId, partId);
      setState('saved');
    } catch {
      setState('error');
    }
  }

  return (
    <div className="flex items-center gap-3" aria-live="polite">
      {state === 'error' && (
        <span className="text-sm text-danger">{t('Not saved. Try again.')}</span>
      )}
      <Button variant="secondary" onClick={save} disabled={state === 'saving'}>
        {state === 'saved'
          ? `\u2713 ${t('Bookmarked')}`
          : state === 'saving'
            ? t('Saving...')
            : `\u2606 ${t('Bookmark this spot')}`}
      </Button>
    </div>
  );
}
