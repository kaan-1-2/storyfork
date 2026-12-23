import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../features/auth/auth-context.js';
import { AuthForm } from '../features/auth/auth-form.jsx';
import { safeReturnPath } from '../api/return-path.js';
import { useI18n } from '../i18n/i18n-context.js';

export function AuthPage({ mode = 'login' }) {
  const auth = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const destination = (user) =>
    safeReturnPath(params.get('returnTo'), user?.role === 'admin' ? '/admin' : '/library');
  if (auth.status === 'authenticated') return <Navigate to={destination(auth.user)} replace />;
  if (auth.status === 'expired')
    return <div className="page-width py-16">{t('Restore your session to continue.')}</div>;
  if (auth.status === 'loading')
    return (
      <div className="page-width py-16" role="status">
        {t('Checking your session…')}
      </div>
    );
  if (auth.status === 'error')
    return (
      <div className="page-width py-16">
        <p role="alert">{t(auth.error)}</p>
        <button className="button button-secondary mt-4" onClick={auth.retry}>
          {t('Try again')}
        </button>
      </div>
    );
  return (
    <section className="page-width py-12 md:py-16">
      <div className="auth-card">
        <p className="eyebrow">{t('Your next chapter')}</p>
        <h1 className="mt-3 font-serif text-4xl">
          {mode === 'register' ? t('Every author starts somewhere.') : t('Welcome back.')}
        </h1>
        <p className="mt-4 leading-relaxed text-muted">
          {mode === 'register'
            ? t('Create your account to read, choose, and add your voice.')
            : t(
                'Sign in to return to your stories. Members and administrators use the same account entrance.',
              )}
        </p>
        <AuthForm
          mode={mode}
          onSuccess={(user) => navigate(destination(user), { replace: true })}
        />
      </div>
    </section>
  );
}
