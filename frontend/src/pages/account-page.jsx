import { useState } from 'react';
import { useAuth } from '../features/auth/auth-context.js';

export function AccountPage() {
  const auth = useAuth();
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
        <p className="eyebrow">Your account</p>
        <h1 className="mt-3 font-serif text-4xl">Welcome, {user.displayName}.</h1>
        <dl className="mt-7 space-y-5">
          <div>
            <dt className="text-sm text-muted">Display name</dt>
            <dd className="mt-1 font-semibold">{user.displayName}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Email address</dt>
            <dd className="mt-1">{user.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Account type</dt>
            <dd className="mt-1">{user.role === 'admin' ? 'Administrator' : 'Member'}</dd>
          </div>
        </dl>
        <button className="button button-secondary mt-7" onClick={refresh} disabled={pending}>
          {pending ? 'Refreshing…' : 'Refresh account'}
        </button>
        <p className="mt-3 text-sm text-muted" role="status">
          {message}
        </p>
      </div>
    </section>
  );
}
