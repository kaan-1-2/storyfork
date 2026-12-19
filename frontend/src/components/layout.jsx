import { NavLink, Outlet, Link } from 'react-router-dom';

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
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
          <nav aria-label="Main navigation" className="flex flex-wrap gap-1 text-sm font-semibold">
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
          </nav>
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
  );
}
