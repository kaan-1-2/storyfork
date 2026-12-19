import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <div className="page-width">
      <section
        className="grid items-center gap-12 py-16 md:grid-cols-[1.1fr_0.9fr] md:py-24"
        aria-labelledby="welcome-title"
      >
        <div>
          <p className="eyebrow">A different kind of storytelling</p>
          <h1
            id="welcome-title"
            className="mt-5 max-w-2xl font-serif text-5xl leading-[1.08] tracking-tight text-ink md:text-7xl"
          >
            Every choice opens <em className="text-plum">a story.</em>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
            Follow a path you did not expect. Or leave a few words for someone else to follow. There
            is more than one way to turn the page.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link className="button button-primary" to="/stories">
              Explore branching stories <span aria-hidden="true">↗</span>
            </Link>
            <Link className="button button-secondary" to="/community">
              Write the next chapter
            </Link>
          </div>
          <p className="mt-6 text-sm text-muted">
            Our first stories are on their way. Make yourself at home.
          </p>
        </div>
        <div className="story-illustration" aria-hidden="true">
          <div className="illustration-orbit"></div>
          <div className="floating-note note-one">
            What if you took
            <br />
            the other path?
          </div>
          <div className="book-cover">
            <span className="text-xs uppercase tracking-[0.25em] text-white/75">
              An unwritten adventure
            </span>
            <div className="book-path">Y</div>
            <span className="font-serif text-3xl text-white">
              The story
              <br />
              starts with you.
            </span>
            <div className="mt-5 h-px w-12 bg-white/50"></div>
          </div>
          <div className="floating-note note-two">
            One beginning.
            <br />
            So many possibilities.
          </div>
          <span className="illustration-star star-one">✦</span>
          <span className="illustration-star star-two">✧</span>
        </div>
      </section>
      <section className="pb-12" aria-labelledby="two-ways">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Your next page</p>
            <h2 id="two-ways" className="mt-2 font-serif text-3xl text-ink">
              Two ways to get lost in a story
            </h2>
          </div>
          <span className="text-sm text-muted">A reader today. An author tomorrow.</span>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <article className="mode-card">
            <span className="mode-number">01 / Choose your path</span>
            <h3 className="mt-5 font-serif text-2xl">Branching stories</h3>
            <p className="mt-3 leading-relaxed text-muted">
              An author sets the scene. You decide what happens next. Follow different choices and
              discover where each ending leads.
            </p>
            <Link className="text-link mt-6" to="/stories">
              Find your next adventure <span aria-hidden="true">→</span>
            </Link>
          </article>
          <article className="mode-card bg-lilac">
            <span className="mode-number">02 / Pass the pen</span>
            <h3 className="mt-5 font-serif text-2xl">Stories we write together</h3>
            <p className="mt-3 leading-relaxed text-muted">
              Begin with a shared opening, add your own continuation, and let another imagination
              carry it further. Every branch has a new voice.
            </p>
            <Link className="text-link mt-6" to="/community">
              See where a story could go <span aria-hidden="true">→</span>
            </Link>
          </article>
        </div>
      </section>
    </div>
  );
}
