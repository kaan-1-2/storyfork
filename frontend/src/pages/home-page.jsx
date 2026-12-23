import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';

import { storiesApi } from '../api/stories.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { CinematicScene } from '../components/scenes/cinematic-scene.jsx';
import { StoryCard } from '../components/story-card.jsx';

import { ButtonLink, LoadingState, EmptyState, ErrorState } from '../components/ui.jsx';
import { useI18n } from '../i18n/i18n-context.js';

// The landing page plays like the stories do: a choice changes the world behind it.
const PATHS = [
  {
    scene: 'forest',
    label: 'Follow the red thread',
    line: 'Every leaf here is a letter nobody sent.',
  },
  {
    scene: 'wolf',
    label: 'Wake the paper wolf',
    line: 'It has been looking for someone for fifty years.',
  },
  {
    scene: 'tunnel',
    label: 'Go down with the lantern',
    line: 'You are not the only one down here.',
  },
];

function Hero() {
  const { t, language } = useI18n();
  const [path, setPath] = useState(null);
  const scene = path?.scene ?? 'village';

  return (
    <>
      <div className="hero-stage" aria-hidden="true">
        <CinematicScene key={scene} scene={scene} tension={path ? 0.7 : 0.25} />
      </div>

      <section className="page-width hero" aria-labelledby="welcome-title">
        <p className="eyebrow">{t('A different kind of storytelling')}</p>

        <h1
          id="welcome-title"
          className="mt-4 max-w-2xl font-serif text-5xl leading-[1.05] tracking-tight text-ink md:text-7xl"
        >
          {language === 'tr' ? (
            <>
              Her seçim <em className="text-plum">yeni bir hikâye</em> açar.
            </>
          ) : (
            <>
              Every choice opens <em className="text-plum">a story.</em>
            </>
          )}
        </h1>

        <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink/85" aria-live="polite">
          {t(path?.line ?? 'The bell is ringing for someone you love. Which way do you go?')}
        </p>

        <div
          className="mt-6 grid w-full max-w-md gap-2.5"
          role="group"
          aria-label={t('Try a choice')}
        >
          {PATHS.map((option, index) => (
            <button
              key={option.scene}
              type="button"
              className="hero-choice"
              aria-pressed={option === path}
              onClick={() => setPath(option)}
            >
              <kbd className="cine-key" aria-hidden="true">
                {index + 1}
              </kbd>
              {t(option.label)}
            </button>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink to="/stories">
            {t('Enter the story')}
            <span aria-hidden="true">{'\u2192'}</span>
          </ButtonLink>

          <ButtonLink to="/community" variant="secondary">
            {t('Write the next chapter')}
          </ButtonLink>
        </div>
      </section>
    </>
  );
}

export function HomePage() {
  const { t } = useI18n();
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
    <>
      <Hero />

      <div className="page-width">
        {/* Story modes */}

        <section className="pb-16" aria-labelledby="two-ways">
          <div className="mb-7">
            <p className="eyebrow">{t('Your next page')}</p>

            <h2 id="two-ways" className="mt-2 font-serif text-3xl text-ink sm:text-4xl">
              {t('Two ways to get lost in a story')}
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <article className="poster">
              <img src="/covers/lantern-tunnel.jpg" alt="" loading="lazy" />
              <span className="mode-number">{t('01 / Choose your path')}</span>
              <h3 className="mt-3 font-serif text-3xl">{t('Branching stories')}</h3>
              <p className="mt-3 leading-relaxed text-muted">
                {t(
                  'Hold your breath, run, search the dark with a lantern. At least fifteen choices lie between you and any ending.',
                )}
              </p>
              <Link className="text-link mt-3" to="/stories">
                {t('Find your next adventure')}
                <span aria-hidden="true">{'\u2192'}</span>
              </Link>
            </article>

            <article className="poster">
              <img src="/covers/open-book.jpg" alt="" loading="lazy" />
              <span className="mode-number">{t('02 / Pass the pen')}</span>
              <h3 className="mt-3 font-serif text-3xl">{t('Stories we write together')}</h3>
              <p className="mt-3 leading-relaxed text-muted">
                {t(
                  'Begin with a shared opening, add your own continuation, and let another imagination carry it further. Every branch has a new voice.',
                )}
              </p>
              <Link className="text-link mt-3" to="/community">
                {t('See where a story could go')}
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
              <p className="eyebrow">{t('From the bookshelf')}</p>

              <h2
                id="recent-stories-title"
                className="mt-2 font-serif text-3xl text-ink sm:text-4xl"
              >
                {t('Recently published stories')}
              </h2>

              <p className="mt-3 max-w-xl leading-relaxed text-muted">
                {t(
                  'Discover new worlds, unexpected decisions, and stories waiting for your next choice.',
                )}
              </p>
            </div>

            <ButtonLink to="/stories" variant="secondary">
              {t('View all stories')}
              <span aria-hidden="true">{'\u2192'}</span>
            </ButtonLink>
          </div>

          {loading ? (
            <LoadingState message={t('Finding your next adventure...')} />
          ) : error ? (
            <ErrorState
              title={t('We could not load the bookshelf')}
              message={error.message}
              onRetry={retryFeaturedStories}
            />
          ) : stories.length === 0 ? (
            <EmptyState
              title={t('The bookshelf is waiting')}
              description={t(
                'There are no published branching stories yet. Check back later or start writing your own.',
              )}
              action={<ButtonLink to="/my-stories">{t('Create a story')}</ButtonLink>}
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
          <p className="eyebrow">{t('Every writer starts somewhere')}</p>

          <h2
            id="author-invitation-title"
            className="mt-4 font-serif text-3xl text-ink sm:text-4xl"
          >
            {t('Your story starts with a choice.')}
          </h2>

          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted">
            {t(
              'Create your own branching adventure, build different paths, and share your imagination with the StoryFork community.',
            )}
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <ButtonLink to="/my-stories">{t('Start writing')}</ButtonLink>

            <ButtonLink to="/stories" variant="secondary">
              {t('Explore stories')}
            </ButtonLink>
          </div>
        </section>
      </div>
    </>
  );
}
