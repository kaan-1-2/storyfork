import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../features/auth/auth-context.js';
import { SessionRecovery } from '../features/auth/session-recovery.jsx';

export function Layout() {
  const auth = useAuth();
  const navigate = useNavigate();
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
        className="min-h-screen flex flex-col"
        inert={expired}
        aria-hidden={expired || undefined}
        onFocusCapture={(event) => auth.rememberFocus(event.target)}
      >
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <header className="border-b border-line bg-paper/95">
          <div className="page-width flex flex-wrap items-center justify-between gap-4 py-5">
            <Link
              to="/"
              className="flex items-center gap-3 text-ink no-underline"
              aria-label="StoryFork home"
            >
              <span className="brand-mark" aria-hidden="true">
                Y
              </span>
              <span className="font-serif text-2xl font-bold tracking-tight">
                StoryFork<span className="text-amber">.</span>
              </span>
            </Link>
            <nav
              aria-label="Main navigation"
              className="flex flex-wrap gap-1 text-sm font-semibold"
            >
              <NavLink to="/" end className="nav-link">
                Home
              </NavLink>
              <NavLink to="/stories" className="nav-link">
                Branching stories
              </NavLink>
              <NavLink to="/community" className="nav-link">
                Write together
              </NavLink>
              <NavLink to="/status" className="nav-link">
                Connection
              </NavLink>
              {auth.user && (
                <>
                  <NavLink to="/my-stories" className="nav-link">
                    My stories
                  </NavLink>
                  <NavLink to="/library" className="nav-link">
                    Library
                  </NavLink>
                  <NavLink to="/contributions" className="nav-link">
                    Contributions
                  </NavLink>
                  {auth.user.role === 'admin' && (
                    <NavLink to="/admin" className="nav-link">
                      Admin
                    </NavLink>
                  )}
                </>
              )}
            </nav>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {auth.status === 'loading' && (
                <span role="status" className="text-muted">
                  Checking session…
                </span>
              )}
              {auth.status === 'error' && (
                <button className="button button-secondary" onClick={auth.retry}>
                  Retry connection
                </button>
              )}
              {auth.status === 'anonymous' && (
                <>
                  <Link to="/login" className="nav-link">
                    Sign in
                  </Link>
                  <Link to="/register" className="button button-primary">
                    Create account
                  </Link>
                </>
              )}
              {auth.user && (
                <>
                  <Link to="/account" className="nav-link">
                    {auth.user.displayName}
                  </Link>
                  <button
                    className="button button-secondary"
                    disabled={loggingOut}
                    onClick={logout}
                  >
                    {loggingOut ? 'Signing out…' : 'Sign out'}
                  </button>
                </>
              )}
              {error && (
                <p role="alert" className="text-danger">
                  {error}
                </p>
              )}
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex-1">
          <Outlet />
        </main>
        <footer className="border-t border-line mt-12">
          <div className="page-width flex flex-wrap justify-between gap-3 py-7 text-sm text-muted">
            <p>StoryFork · A place for stories to find new paths.</p>
            <p>Read a little. Imagine a little further.</p>
          </div>
        </footer>
      </div>
      {expired && <SessionRecovery />}
    </>
  );
}
