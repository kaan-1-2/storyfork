import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './auth-context.js';
import { AuthForm } from './auth-form.jsx';
import { safeReturnPath } from '../../api/return-path.js';
import { useI18n } from '../../i18n/i18n-context.js';

export function SessionRecovery() {
  const auth = useAuth();
  const { t } = useI18n();
  const dialog = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    const previous = auth.recoveryFocus.current || document.activeElement;
    // A native modal dialog lies above the reader and above any dialog that is already open.
    if (!dialog.current.open) dialog.current.showModal();
    dialog.current.querySelector('input[type="password"]')?.focus();
    return () => {
      requestAnimationFrame(() => {
        const target =
          previous instanceof HTMLElement &&
          previous.isConnected &&
          !['BODY', 'HTML'].includes(previous.tagName)
            ? previous
            : document.getElementById('main');
        target?.focus();
      });
    };
  }, [auth.recoveryFocus]);
  // Escape must not close this window: the page behind it needs a session.
  function trap(event) {
    if (event.key === 'Escape') event.preventDefault();
    if (event.key !== 'Tab') return;
    const elements = [
      ...dialog.current.querySelectorAll('input:not([disabled]),button:not([disabled]),a[href]'),
    ];
    const first = elements[0],
      last = elements.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }
  function leave() {
    const returnTo = safeReturnPath(location.pathname + location.search);
    auth.leave();
    navigate(`/login?returnTo=${encodeURIComponent(returnTo)}`, { replace: true });
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="session-heading"
      aria-describedby="session-description"
      className="auth-card session-dialog"
      onKeyDown={trap}
      onCancel={(event) => event.preventDefault()}
    >
      <p className="eyebrow">{t('Your words are still here')}</p>
      <h2 id="session-heading" className="mt-3 font-serif text-3xl">
        {t('Sign in to continue.')}
      </h2>
      <p id="session-description" className="mt-4 text-muted">
        {t(
          'Your session expired. Sign in with the same account to keep working. Your previous action will not be submitted automatically.',
        )}
      </p>
      <AuthForm fixedEmail={auth.lastUser?.email} />
      <p className="mt-5 text-xs text-muted">{t('Leaving this page discards any unsaved text.')}</p>
      <button className="button button-secondary mt-3 w-full" onClick={leave}>
        {t('Leave this page')}
      </button>
    </dialog>
  );
}
