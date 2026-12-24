import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';

import { playthroughsApi } from '../api/playthroughs.js';
import { storiesApi } from '../api/stories.js';
import { useAuth } from '../features/auth/auth-context.js';
import { DOORS, storyEntryPath } from '../features/home/doors.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { CinematicScene } from '../components/scenes/cinematic-scene.jsx';
import { StoryCard } from '../components/story-card.jsx';

import { ButtonLink, LoadingState, EmptyState, ErrorState } from '../components/ui.jsx';
import { useI18n } from '../i18n/i18n-context.js';

// The landing page is a set of real doors: each choice shows a story, and the button enters it.
function Hero() {
  const { t, tc, language } = useI18n();
  const { user } = useAuth();
  const [door, setDoor] = useState(DOORS[0]);
  const userId = user?.id;
  const progressQuery = useApiQuery(
    useCallback(
      (signal) => {
        void userId;
        return playthroughsApi.listProgress({ pageSize: 50 }, { signal });
      },
      [userId],
    ),
    { enabled: Boolean(userId) },
  );
  const progress = progressQuery.data?.data.find((entry) => entry.story.id === door.storyId);
  const title = tc(door.title);

  return (
    <>
      <div className="hero-stage" aria-hidden="true">
        <CinematicScene scene={door.scene} tension={0.45} />
      </div>

      <section className="page-width hero" aria-labelledby="welcome-title">
        <p className="eyebrow">{t('Five stories. Which one is calling you?')}</p>

        <h1
          id="welcome-title"
          className="mt-4 max-w-2xl font-serif text-5xl leading-[1.05] tracking-tight text-ink md:text-6xl"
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

        <p
          key={door.storyId}
          className="fade-up mt-5 min-h-[3.5rem] max-w-xl text-lg leading-relaxed text-ink/90"
          aria-live="polite"
        >
          {t(door.line)}
        </p>

        <div className="door-actions mt-5 flex flex-wrap gap-3">
          <ButtonLink to={storyEntryPath(door.storyId)}>
            {progress?.status === 'active'
              ? t('Continue: {title}', { title })
              : progress?.status === 'completed'
                ? t('Return to: {title}', { title })
                : t('Enter: {title}', { title })}
            <span aria-hidden="true">{'\u2192'}</span>
          </ButtonLink>

          <ButtonLink to="/stories" variant="secondary">
            {t('View all stories')}
          </ButtonLink>

          <ButtonLink to="/my-stories" variant="secondary">
            {t('Write your own story')}
          </ButtonLink>
        </div>

        <p className="mt-3 text-sm text-ink/75">
          {progress?.status === 'active'
            ? t('Your progress is saved. Choices made: {count}.', { count: progress.step })
            : progress?.status === 'completed'
              ? t('You reached an ending. See it again or start over.')
              : user
                ? t('The story starts right away.')
                : t('Sign in once, and the story starts right after.')}
        </p>
        <div className="hero-doors" role="group" aria-label={t('Choose a story')}>
          {DOORS.map((option) => (
            <button
              key={option.storyId}
              type="button"
              className="hero-door"
              aria-pressed={option === door}
              onClick={() => setDoor(option)}
            >
              <img src={`/covers/${option.cover}.jpg`} alt="" />
              <span className="hero-door-text">
                <span className="block font-serif text-lg font-bold leading-tight">
                  {tc(option.title)}
                </span>
                <span className="mt-1 block text-sm">{t(option.teaser)}</span>
              </span>
            </button>
          ))}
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
