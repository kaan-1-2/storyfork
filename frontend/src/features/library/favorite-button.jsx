import { useState } from 'react';

import { personalApi } from '../../api/personal.js';
import { useAuth } from '../auth/auth-context.js';
import { Button } from '../../components/ui.jsx';
import { useI18n } from '../../i18n/i18n-context.js';

export function FavoriteButton({ storyId }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const [favorited, setFavorited] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  if (!user) return null;

  async function toggle() {
    setPending(true);
    setError(false);

    try {
      if (favorited) await personalApi.removeFavorite(storyId);
      else await personalApi.addFavorite(storyId);
      setFavorited(!favorited);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-3" aria-live="polite">
      <Button variant="secondary" onClick={toggle} disabled={pending} aria-pressed={favorited}>
        {favorited ? `\u2665 ${t('In your favorites')}` : `\u2661 ${t('Add to favorites')}`}
      </Button>
      {error && <span className="text-sm text-danger">{t('Could not update favorites.')}</span>}
    </span>
  );
}
