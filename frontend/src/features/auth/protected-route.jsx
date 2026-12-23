import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { useAuth } from './auth-context.js';
import { safeReturnPath } from '../../api/return-path.js';
import { useI18n } from '../../i18n/i18n-context.js';

export function ProtectedRoute({ admin = false }) {
  const auth = useAuth();
  const { t } = useI18n();
  const location = useLocation();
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
  const identity = auth.user || (auth.status === 'expired' ? auth.lastUser : null);
  if (!identity)
    return (
      <Navigate
        to={`/login?returnTo=${encodeURIComponent(safeReturnPath(location.pathname + location.search + location.hash))}`}
        replace
      />
    );
  if (admin && identity.role !== 'admin')
    return (
      <section className="page-width py-16">
        <p className="eyebrow">{t('Access restricted')}</p>
        <h1 className="mt-3 font-serif text-4xl">{t('This area is for administrators.')}</h1>
        <Link to="/library" className="button button-primary mt-6">
          {t('Go to your library')}
        </Link>
      </section>
    );
  return (
    <div key={identity.id}>
      <Outlet />
    </div>
  );
}
