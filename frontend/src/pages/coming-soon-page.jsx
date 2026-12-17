import { Link, useLocation } from 'react-router-dom';

const titles = {
  '/stories': 'Your next adventure is on its way.',
  '/community': 'A shared story is taking shape.',
  '/my-stories': 'A place for your stories.',
  '/library': 'Your reading shelf is on its way.',
  '/contributions': 'Your contributions, together.',
  '/admin': 'Your administrator workspace.',
};

export function ComingSoonPage() {
  const { pathname } = useLocation();
  return (
    <section className="page-width py-20">
      <div className="max-w-xl">
        <p className="eyebrow">Coming soon</p>
        <h1 className="mt-4 font-serif text-4xl leading-tight">
          {titles[pathname] || 'Another chapter is on its way.'}
        </h1>
        <p className="mt-5 text-muted leading-relaxed">
          We are getting this corner of StoryFork ready. Come back soon to read, choose, and write
          something unexpected.
        </p>
        <Link className="button button-primary mt-7" to="/">
          Back to the beginning
        </Link>
      </div>
    </section>
  );
}
