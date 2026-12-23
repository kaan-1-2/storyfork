import { useState } from 'react';
import { useAuth } from '../features/auth/auth-context.js';
import { useI18n } from '../i18n/i18n-context.js';

export function AccountPage() {
  const auth = useAuth();
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const user = auth.user || auth.lastUser;
  async function refresh() {
    setPending(true);
    setMessage('');
    try {
      await auth.retry();
      setMessage('Account details refreshed.');
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="page-width py-12">
      <div className="auth-card">
        <p className="eyebrow">{t('Your account')}</p>
        <h1 className="mt-3 font-serif text-4xl">
          {t('Welcome, {name}.', { name: user.displayName })}
        </h1>
        <dl className="mt-7 space-y-5">
          <div>
            <dt className="text-sm text-muted">{t('Display name')}</dt>
            <dd className="mt-1 font-semibold">{user.displayName}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">{t('Email address')}</dt>
            <dd className="mt-1">{user.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">{t('Account type')}</dt>
            <dd className="mt-1">{user.role === 'admin' ? t('Administrator') : t('Member')}</dd>
          </div>
        </dl>
        <button className="button button-secondary mt-7" onClick={refresh} disabled={pending}>
          {pending ? t('Refreshing…') : t('Refresh account')}
        </button>
        <p className="mt-3 text-sm text-muted" role="status">
          {t(message)}
        </p>
      </div>
    </section>
  );
}
