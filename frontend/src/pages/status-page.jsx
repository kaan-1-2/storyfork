import { useFoundation } from '../hooks/use-foundation.js';

export function StatusPage() {
  const { loading, health, catalogue, error, retry } = useFoundation();
  return (
    <section className="page-width py-14" aria-labelledby="connection-title">
      <p className="eyebrow">A quick check-in</p>
      <h1 id="connection-title" className="mt-3 font-serif text-4xl">
        Your connection to StoryFork
      </h1>
      <p className="mt-4 max-w-xl text-muted leading-relaxed">
        Check that our services are available and discover the genres and artwork waiting for your
        stories.
      </p>
      <div
        className="mt-8 rounded-2xl border border-line bg-white p-6"
        aria-live="polite"
        aria-busy={loading}
      >
        <p className="font-semibold">
          {loading
            ? 'Checking connection…'
            : health?.status === 'ok'
              ? 'StoryFork is connected.'
              : 'StoryFork is temporarily unavailable.'}
        </p>
        <p className="mt-2 text-sm text-muted">
          {loading
            ? 'This should only take a moment.'
            : health?.status === 'ok'
              ? 'The application service and database are responding.'
              : 'Please try again in a moment.'}
        </p>
        {error && (
          <p role="alert" className="mt-4 text-danger">
            {error}
          </p>
        )}
        <button
          type="button"
          className="button button-secondary mt-5"
          onClick={retry}
          disabled={loading}
        >
          {loading ? 'Checking…' : 'Check again'}
        </button>
      </div>
      {catalogue && (
        <div className="mt-10">
          <h2 className="font-serif text-2xl">A little inspiration</h2>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Available genres">
            {catalogue.genres.map((genre) => (
              <li
                key={genre.key}
                className="rounded-full border border-line bg-white px-4 py-2 text-sm"
              >
                {genre.label}
              </li>
            ))}
          </ul>
          <div className="mt-7 grid gap-5 sm:grid-cols-3">
            {catalogue.covers.map((cover) => (
              <figure
                key={cover.key}
                className="overflow-hidden rounded-xl border border-line bg-white"
              >
                <img
                  src={cover.url}
                  alt={cover.label}
                  className="aspect-[4/3] w-full object-cover"
                />
                <figcaption className="p-4">
                  <p className="font-semibold">{cover.label}</p>
                  <p className="mt-1 text-xs text-muted">{cover.attribution}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
