import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="page-width py-20">
      <p className="eyebrow">Page not found</p>
      <h1 className="mt-4 font-serif text-4xl">This path ends here.</h1>
      <p className="mt-5 text-muted">
        The page you are looking for may have moved. There is always another way back.
      </p>
      <Link className="button button-primary mt-7" to="/">
        Return home
      </Link>
    </section>
  );
}
