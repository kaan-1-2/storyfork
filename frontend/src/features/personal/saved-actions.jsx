import { useCallback, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { personalAreaApi } from '../../api/personal-area.js';
import { useApiQuery } from '../../hooks/use-api-query.js';
import { useI18n } from '../../i18n/i18n-context.js';
import { useAuth } from '../auth/auth-context.js';
import { Alert, Button, ButtonLink, ErrorState } from '../../components/ui.jsx';
import { findSavedEntry, positionIsSaved } from './personal-state.js';

function SavedAction({ kind, resourceId, partId = null, available = true }) {
  const { t } = useI18n();
  const auth = useAuth();
  const userId = auth.user?.id;
  const query = useApiQuery(
    useCallback(
      (signal) => {
        void userId;
        return findSavedEntry(personalAreaApi, kind, resourceId, signal);
      },
      [kind, resourceId, userId],
    ),
    { enabled: Boolean(userId) },
  );
  const [pending, setPending] = useState(false);
  const [intent, setIntent] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = useRef(false);
  const favorite = kind === 'favorites';
  const saved = favorite ? Boolean(query.data) : positionIsSaved(query.data, partId);

  async function mutate(operation) {
    if (busy.current || auth.status !== 'authenticated') return;
    busy.current = true;
    setPending(true);
    setIntent(operation);
    setError('');
    setNotice('');
    try {
      if (favorite) {
        if (operation === 'save') await personalAreaApi.saveFavorite(resourceId);
        else await personalAreaApi.removeFavorite(resourceId);
      } else if (operation === 'save') await personalAreaApi.saveBookmark(resourceId, partId);
      else await personalAreaApi.removeBookmark(resourceId);
      setNotice(
        operation === 'save'
          ? favorite
            ? 'Favorite saved.'
            : 'Reading position saved.'
          : favorite
            ? 'Favorite removed.'
            : 'Bookmark removed.',
      );
      setIntent(null);
      query.retry();
    } catch (failure) {
      setError(
        `${failure.message} ${t('The change was not confirmed. Retry the same action or refresh saved state.')}`,
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  if (query.loading)
    return (
      <p role="status" className="text-sm text-muted">
        {t('Checking saved state...')}
      </p>
    );
  if (query.error)
    return (
      <ErrorState
        title={t('Saved state could not be loaded')}
        message={query.error.message}
        onRetry={query.retry}
      />
    );
  return (
    <div className="space-y-3" aria-busy={pending}>
      {notice && <Alert variant="success">{t(notice)}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}
      {!favorite && query.data && !saved && (
        <p className="text-sm text-muted">
          {t('A different or now-unavailable position in this story is saved.')}
        </p>
      )}
      {!available && (
        <p className="text-sm text-muted">
          {t('This unavailable part cannot be saved as a new position.')}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {intent && error ? (
          <>
            <Button
              disabled={pending || auth.status !== 'authenticated'}
              onClick={() => mutate(intent)}
            >
              {pending ? t('Saving...') : intent === 'save' ? t('Retry save') : t('Retry removal')}
            </Button>
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => {
                setIntent(null);
                setError('');
                query.retry();
              }}
            >
              {t('Refresh saved state')}
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="secondary"
              aria-pressed={saved}
              disabled={pending || auth.status !== 'authenticated' || (!favorite && !available)}
              onClick={() => mutate(favorite && saved ? 'remove' : 'save')}
            >
              {pending
                ? t('Saving...')
                : favorite
                  ? saved
                    ? t('Remove favorite')
                    : t('Add to favorites')
                  : saved
                    ? t('Save this position again')
                    : t('Save this position')}
            </Button>
            {!favorite && query.data && (
              <Button
                variant="secondary"
                disabled={pending || auth.status !== 'authenticated'}
                onClick={() => mutate('remove')}
              >
                {t('Remove bookmark')}
              </Button>
            )}
          </>
        )}
      </div>
      {!favorite && saved && (
        <p role="status" className="text-sm font-semibold text-plum">
          {t('This position is saved.')}
        </p>
      )}
    </div>
  );
}

function AuthenticatedSave({ kind, resourceId, partId, available }) {
  const { t } = useI18n();
  const auth = useAuth();
  const location = useLocation();
  if (auth.status === 'loading') return <p role="status">{t('Checking your session...')}</p>;
  if (auth.status === 'error')
    return (
      <ErrorState
        title={t('Your session could not be checked')}
        message={t(auth.error)}
        onRetry={auth.retry}
      />
    );
  const identity = auth.user || (auth.status === 'expired' ? auth.lastUser : null);
  if (!identity)
    return (
      <ButtonLink
        variant="secondary"
        to={`/login?returnTo=${encodeURIComponent(location.pathname + location.search)}`}
      >
        {kind === 'favorites'
          ? t('Sign in to save a favorite')
          : t('Sign in to save your position')}
      </ButtonLink>
    );
  return (
    <SavedAction
      key={`${identity.id}:${kind}:${resourceId}:${partId ?? ''}`}
      kind={kind}
      resourceId={resourceId}
      partId={partId}
      available={available}
    />
  );
}

export function FavoriteAction({ storyId }) {
  return <AuthenticatedSave kind="favorites" resourceId={storyId} />;
}
export function BookmarkAction({ position }) {
  return (
    <AuthenticatedSave
      kind="bookmarks"
      resourceId={position.communityStoryId}
      partId={position.partId}
      available={position.available}
    />
  );
}
