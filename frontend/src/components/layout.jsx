import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../features/auth/auth-context.js';
import { SessionRecovery } from '../features/auth/session-recovery.jsx';
import { Button, ButtonLink, Alert } from './ui.jsx';

function Navigation({ user, onNavigate }) {
  return (
    <>
      <NavLink to="/" end className="nav-link" onClick={onNavigate}>
        Home
      </NavLink>

      <NavLink to="/stories" className="nav-link" onClick={onNavigate}>
        Branching stories
      </NavLink>

      <NavLink to="/community" className="nav-link" onClick={onNavigate}>
        Write together
      </NavLink>

      <NavLink to="/status" className="nav-link" onClick={onNavigate}>
        Connection
      </NavLink>

      {user && (
        <>
          <NavLink to="/my-stories" className="nav-link" onClick={onNavigate}>
            My stories
          </NavLink>

          <NavLink to="/library" className="nav-link" onClick={onNavigate}>
            Library
          </NavLink>

          <NavLink to="/contributions" className="nav-link" onClick={onNavigate}>
            Contributions
          </NavLink>

          {user.role === 'admin' && (
            <NavLink to="/admin" className="nav-link" onClick={onNavigate}>
              Admin
            </NavLink>
          )}
        </>
      )}
    </>
  );
}

function AccountActions({ auth, loggingOut, onLogout, onNavigate }) {
  return (
    <>
      {auth.status === 'loading' && (
        <span role="status" className="text-sm text-muted">
          Checking session...
        </span>
      )}

      {auth.status === 'error' && (
        <Button variant="secondary" onClick={auth.retry}>
          Retry connection
        </Button>
      )}

      {auth.status === 'anonymous' && (
        <>
          <Link to="/login" className="nav-link" onClick={onNavigate}>
            Sign in
          </Link>

          <ButtonLink to="/register" onClick={onNavigate}>
            Create account
          </ButtonLink>
        </>
      )}

      {auth.user && (
        <>
          <Link to="/account" className="nav-link" onClick={onNavigate}>
            {auth.user.displayName}
          </Link>

          <Button variant="secondary" disabled={loggingOut} onClick={onLogout}>
            {loggingOut ? 'Signing out...' : 'Sign out'}
          </Button>
        </>
      )}
    </>
  );
}

function Header({ auth, loggingOut, onLogout, error }) {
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
    <header className="border-b border-line bg-paper">
      <div className="page-width py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-3 text-ink no-underline"
            aria-label="StoryFork home"
            onClick={closeMenu}
          >
            <span className="brand-mark" aria-hidden="true">
              Y
            </span>

            <span className="font-serif text-2xl font-bold tracking-tight">
              StoryFork<span className="text-amber">.</span>
            </span>
          </Link>

          <div className="hidden flex-wrap items-center gap-3 lg:flex">
            <AccountActions {...accountProps} />
          </div>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((previous) => !previous)}
            className="flex min-h-11 items-center gap-2 rounded-lg border border-muted px-4 text-sm font-semibold text-plum lg:hidden"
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
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
            </svg>

            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>

        <nav
          aria-label="Main navigation"
          className="mt-4 hidden flex-wrap items-center gap-1 border-t border-line pt-3 text-sm font-semibold lg:flex"
        >
          <Navigation user={auth.user} />
        </nav>

        <div id="mobile-navigation" hidden={!menuOpen} className="lg:hidden">
          <nav
            aria-label="Mobile navigation"
            className="mt-4 flex flex-col gap-1 border-t border-line pt-4 text-sm font-semibold"
          >
            <Navigation user={auth.user} onNavigate={closeMenu} />
          </nav>

          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
            <AccountActions {...accountProps} />
          </div>
        </div>

        {error && (
          <div className="mt-4">
            <Alert variant="error">{error}</Alert>
          </div>
        )}
      </div>
    </header>
  );
}

export function Layout() {
  const auth = useAuth();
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
        className="flex min-h-screen flex-col"
        inert={expired}
        aria-hidden={expired || undefined}
        onFocusCapture={(event) => auth.rememberFocus(event.target)}
      >
        <a href="#main" className="skip-link">
          Skip to content
        </a>

        <Header
          key={location.pathname}
          auth={auth}
          loggingOut={loggingOut}
          onLogout={logout}
          error={error}
        />

        <main id="main" tabIndex={-1} className="flex-1">
          <Outlet />
        </main>

        <footer className="mt-12 border-t border-line">
          <div className="page-width flex flex-col justify-between gap-4 py-7 text-sm text-muted sm:flex-row">
            <div>
              <Link to="/" className="font-serif text-xl font-bold text-ink">
                StoryFork<span className="text-amber">.</span>
              </Link>

              <p className="mt-2">A place for stories to find new paths.</p>
            </div>

            <p className="self-start sm:self-center">Read a little. Imagine a little further.</p>
          </div>
        </footer>
      </div>

      {expired && <SessionRecovery />}
    </>
  );
}
