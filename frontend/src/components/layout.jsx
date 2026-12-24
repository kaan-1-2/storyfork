import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { Suspense, useState } from 'react';
import { useAuth } from '../features/auth/auth-context.js';
import { SessionRecovery } from '../features/auth/session-recovery.jsx';
import { Button, ButtonLink, Alert, LoadingState } from './ui.jsx';
import { LanguageSwitcher } from '../i18n/i18n.jsx';
import { useI18n } from '../i18n/i18n-context.js';
import { ThemeSwitcher } from '../theme/theme-switcher.jsx';

// Each area of the site opens on a frame from one of our own scenes.
const BACKDROPS = [
  ['/stories', 'dusk-village'],
  ['/community', 'river-of-ink'],
  ['/library', 'open-book'],
  ['/contributions', 'open-book'],
  ['/my-stories', 'map-room'],
  ['/editor', 'map-room'],
  ['/login', 'lantern-tunnel'],
  ['/register', 'white-road'],
  ['/account', 'clock-tower'],
  ['/admin', 'clock-tower'],
  ['/status', 'distant-orbit'],
];

function Backdrop({ pathname }) {
  // The home page brings its own live scene.
  if (pathname === '/') return null;
  const name = BACKDROPS.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? 'paper-forest';
  return (
    <div className="site-backdrop" aria-hidden="true">
      <img src={`/covers/${name}.jpg`} alt="" />
    </div>
  );
}

function Navigation({ user, onNavigate }) {
  const { t } = useI18n();
  return (
    <>
      <NavLink to="/" end className="nav-link" onClick={onNavigate}>
        {t('Home')}
      </NavLink>

      <NavLink to="/stories" className="nav-link" onClick={onNavigate}>
        {t('Branching stories')}
      </NavLink>

      <NavLink to="/community" className="nav-link" onClick={onNavigate}>
        {t('Write together')}
      </NavLink>

      {user && (
        <>
          <NavLink to="/my-stories" className="nav-link" onClick={onNavigate}>
            {t('My stories')}
          </NavLink>

          <NavLink to="/library" className="nav-link" onClick={onNavigate}>
            {t('Library')}
          </NavLink>

          <NavLink to="/contributions" className="nav-link" onClick={onNavigate}>
            {t('Contributions')}
          </NavLink>

          {user.role === 'admin' && (
            <NavLink to="/admin" className="nav-link" onClick={onNavigate}>
              {t('Admin')}
            </NavLink>
          )}
        </>
      )}
    </>
  );
}

function AccountActions({ auth, loggingOut, onLogout, onNavigate }) {
  const { t } = useI18n();
  return (
    <>
      {auth.status === 'loading' && (
        <span role="status" className="text-sm text-muted">
          {t('Checking session...')}
        </span>
      )}

      {auth.status === 'error' && (
        <Button variant="secondary" onClick={auth.retry}>
          {t('Retry connection')}
        </Button>
      )}

      {auth.status === 'anonymous' && (
        <>
          <Link to="/login" className="nav-link" onClick={onNavigate}>
            {t('Sign in')}
          </Link>

          <ButtonLink to="/register" onClick={onNavigate}>
            {t('Create account')}
          </ButtonLink>
        </>
      )}

      {auth.user && (
        <>
          <Link to="/account" className="nav-link" onClick={onNavigate}>
            {auth.user.displayName}
          </Link>

          <Button variant="secondary" disabled={loggingOut} onClick={onLogout}>
            {loggingOut ? t('Signing out...') : t('Sign out')}
          </Button>
        </>
      )}
    </>
  );
}

function Header({ auth, loggingOut, onLogout, error }) {
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  const accountProps = {
    auth,
    loggingOut,
    onLogout,
    onNavigate: closeMenu,
  };

  return (
    <header className="relative z-10">
      <div className="page-width py-4">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-3 sm:gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-ink no-underline sm:gap-3"
            aria-label={t('StoryFork home')}
            onClick={closeMenu}
          >
            <img src="/logo.svg" alt="" className="h-9 w-9 sm:h-11 sm:w-11" />

            <span className="font-serif text-xl font-bold tracking-tight sm:text-2xl">
              StoryFork<span className="text-amber">.</span>
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="hidden flex-wrap items-center gap-3 lg:flex">
              <AccountActions {...accountProps} />
            </div>

            <div className="hidden sm:block">
              <ThemeSwitcher />
            </div>

            <LanguageSwitcher />

            <button
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen((previous) => !previous)}
              className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-muted text-sm font-semibold text-plum sm:px-4 lg:hidden"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="h-5 w-5"
              >
                {menuOpen ? (
                  <path d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>

              <span className="max-sm:sr-only">{menuOpen ? t('Close') : t('Menu')}</span>
            </button>
          </div>
        </div>

        <nav
          aria-label={t('Main navigation')}
          className="mt-4 hidden flex-wrap items-center gap-1 border-t border-line/60 pt-3 text-sm font-semibold lg:flex"
        >
          <Navigation user={auth.user} />
        </nav>

        <div id="mobile-navigation" hidden={!menuOpen} className="lg:hidden">
          <nav
            aria-label={t('Mobile navigation')}
            className="mt-4 flex flex-col gap-1 border-t border-line pt-4 text-sm font-semibold"
          >
            <Navigation user={auth.user} onNavigate={closeMenu} />
          </nav>

          <div className="mt-4 sm:hidden">
            <ThemeSwitcher />
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
            <AccountActions {...accountProps} />
          </div>
        </div>

        {error && (
          <div className="mt-4">
            <Alert variant="error">{t(error)}</Alert>
          </div>
        )}
      </div>
    </header>
  );
}

export function Layout() {
  const auth = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');

  async function logout() {
    setLoggingOut(true);
    setError('');

    try {
      await auth.logout();
      navigate('/', { replace: true });
    } catch {
      setError('We could not sign you out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  }

  const expired = auth.status === 'expired';

  return (
    <>
      <div
        className="relative flex min-h-screen flex-col"
        inert={expired}
        aria-hidden={expired || undefined}
        onFocusCapture={(event) => auth.rememberFocus(event.target)}
      >
        <Backdrop pathname={location.pathname} />

        <a href="#main" className="skip-link">
          {t('Skip to content')}
        </a>

        <Header
          key={location.pathname}
          auth={auth}
          loggingOut={loggingOut}
          onLogout={logout}
          error={error}
        />

        <main id="main" tabIndex={-1} className="flex-1">
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </main>

        <footer className="relative mt-12 border-t border-line">
          <div className="page-width flex flex-col justify-between gap-4 py-7 text-sm text-muted sm:flex-row">
            <div>
              <Link
                to="/"
                className="inline-flex items-center gap-2 font-serif text-xl font-bold text-ink"
              >
                <img src="/logo.svg" alt="" className="h-8 w-8" />
                <span>
                  StoryFork<span className="text-amber">.</span>
                </span>
              </Link>

              <p className="mt-2">{t('A place for stories to find new paths.')}</p>
            </div>

            <p className="self-start sm:self-center">
              {t('Read a little. Imagine a little further.')}
            </p>
          </div>
        </footer>
      </div>

      {expired && <SessionRecovery />}
    </>
  );
}
