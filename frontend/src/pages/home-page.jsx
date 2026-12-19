import { useCallback } from 'react';
import { Link } from 'react-router-dom';

import { storiesApi } from '../api/stories.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { StoryCard } from '../components/story-card.jsx';

import { ButtonLink, LoadingState, EmptyState, ErrorState } from '../components/ui.jsx';

export function HomePage() {
  const loadStories = useCallback(
    (signal) =>
      storiesApi.listStories(
        {
          page: 1,
          pageSize: 6,
          sort: 'newest',
        },
        { signal },
      ),
    [],
  );

  const loadCatalogue = useCallback((signal) => storiesApi.getCatalogue({ signal }), []);

  const storiesQuery = useApiQuery(loadStories);
  const catalogueQuery = useApiQuery(loadCatalogue);

  const stories = storiesQuery.data?.data ?? [];
  const genres = catalogueQuery.data?.genres ?? [];
  const covers = catalogueQuery.data?.covers ?? [];

  const loading = storiesQuery.loading || catalogueQuery.loading;

  const error = storiesQuery.error || catalogueQuery.error;

  function retryFeaturedStories() {
    storiesQuery.retry();
    catalogueQuery.retry();
  }

  return (
    <div className="page-width">
      {/* Hero section */}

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
            <ButtonLink to="/stories">
              Explore branching stories
              <span aria-hidden="true">{'\u2197'}</span>
            </ButtonLink>

            <ButtonLink to="/community" variant="secondary">
              Write the next chapter
            </ButtonLink>
          </div>

          <p className="mt-6 text-sm text-muted">
            Find a new adventure, follow your curiosity, and make the story your own.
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

          <span className="illustration-star star-one">{'\u2726'}</span>

          <span className="illustration-star star-two">{'\u2727'}</span>
        </div>
      </section>

      {/* Story modes */}

      <section className="pb-16" aria-labelledby="two-ways">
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
              Find your next adventure
              <span aria-hidden="true">{'\u2192'}</span>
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
              See where a story could go
              <span aria-hidden="true">{'\u2192'}</span>
            </Link>
          </article>
        </div>
      </section>

      {/* Recently published stories */}

      <section
        className="border-t border-line py-16"
        aria-labelledby="recent-stories-title"
        aria-busy={loading}
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow">From the bookshelf</p>

            <h2 id="recent-stories-title" className="mt-2 font-serif text-3xl text-ink sm:text-4xl">
              Recently published stories
            </h2>

            <p className="mt-3 max-w-xl leading-relaxed text-muted">
              Discover new worlds, unexpected decisions, and stories waiting for your next choice.
            </p>
          </div>

          <ButtonLink to="/stories" variant="secondary">
            View all stories
            <span aria-hidden="true">{'\u2192'}</span>
          </ButtonLink>
        </div>

        {loading ? (
          <LoadingState message="Finding your next adventure..." />
        ) : error ? (
          <ErrorState
            title="We could not load the bookshelf"
            message={error.message}
            onRetry={retryFeaturedStories}
          />
        ) : stories.length === 0 ? (
          <EmptyState
            title="The bookshelf is waiting"
            description="There are no published branching stories yet. Check back later or start writing your own."
            action={<ButtonLink to="/my-stories">Create a story</ButtonLink>}
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {stories.map((story) => (
              <StoryCard key={story.id} story={story} genres={genres} covers={covers} />
            ))}
          </div>
        )}
      </section>

      {/* Author invitation */}

      <section
        className="mb-16 rounded-3xl border border-line bg-lilac px-6 py-12 text-center sm:px-12"
        aria-labelledby="author-invitation-title"
      >
        <p className="eyebrow">Every writer starts somewhere</p>

        <h2 id="author-invitation-title" className="mt-4 font-serif text-3xl text-ink sm:text-4xl">
          Your story starts with a choice.
        </h2>

        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted">
          Create your own branching adventure, build different paths, and share your imagination
          with the StoryFork community.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <ButtonLink to="/my-stories">Start writing</ButtonLink>

          <ButtonLink to="/stories" variant="secondary">
            Explore stories
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
