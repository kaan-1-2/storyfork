import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';

import { storiesApi } from '../api/stories.js';
import { useApiQuery } from '../hooks/use-api-query.js';

import { ButtonLink, LoadingState, ErrorState, EmptyState } from '../components/ui.jsx';

export function StoryDetailsPage() {
  const { storyId } = useParams();

  const loadStory = useCallback((signal) => storiesApi.getStory(storyId, { signal }), [storyId]);

  const loadCatalogue = useCallback((signal) => storiesApi.getCatalogue({ signal }), []);

  const storyQuery = useApiQuery(loadStory);
  const catalogueQuery = useApiQuery(loadCatalogue);

  const story = storyQuery.data;

  const genres = catalogueQuery.data?.genres ?? [];
  const covers = catalogueQuery.data?.covers ?? [];

  const loading = storyQuery.loading || catalogueQuery.loading;

  const error = storyQuery.error || catalogueQuery.error;

  const genre = genres.find((item) => item.key === story?.genre);

  const cover = covers.find((item) => item.key === story?.coverKey);

  function retry() {
    storyQuery.retry();
    catalogueQuery.retry();
  }

  const publishedDate = story?.publishedAt
    ? new Intl.DateTimeFormat('en-US', {
        dateStyle: 'long',
      }).format(new Date(story.publishedAt))
    : null;

  return (
    <div className="page-width py-10 sm:py-16">
      <Link
        to="/stories"
        className="inline-flex min-h-11 items-center gap-2 rounded-sm font-semibold text-plum hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum"
      >
        <span aria-hidden="true">{'\u2190'}</span>
        Back to stories
      </Link>

      <div className="mt-8" aria-busy={loading}>
        {loading ? (
          <LoadingState message="Opening the story..." />
        ) : storyQuery.error?.status === 404 ? (
          <EmptyState
            title="Story not found"
            description="This story may have been removed or is no longer available."
            action={<ButtonLink to="/stories">Explore other stories</ButtonLink>}
          />
        ) : error ? (
          <ErrorState
            title="We could not open this story"
            message={error.message}
            onRetry={retry}
          />
        ) : story ? (
          <article
            className="grid items-start gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14"
            aria-labelledby="story-title"
          >
            {/* Story cover */}

            <div className="overflow-hidden rounded-3xl border border-line bg-lilac shadow-sm">
              {cover ? (
                <img src={cover.url} alt="" className="aspect-[4/5] w-full object-cover" />
              ) : (
                <div
                  className="flex aspect-[4/5] flex-col items-center justify-center gap-5 p-8 text-plum"
                  aria-hidden="true"
                >
                  <span className="font-serif text-9xl">Y</span>

                  <span className="text-sm font-semibold uppercase tracking-[0.3em]">
                    StoryFork
                  </span>
                </div>
              )}
            </div>

            {/* Story information */}

            <div className="min-w-0 lg:py-5">
              <p className="eyebrow">{genre?.label || story.genre}</p>

              <h1
                id="story-title"
                className="mt-4 break-words font-serif text-4xl leading-tight text-ink sm:text-5xl lg:text-6xl"
              >
                {story.title}
              </h1>

              <p className="mt-4 break-words text-lg text-muted">
                By{' '}
                <span className="font-semibold text-ink">
                  {story.author?.displayName || 'Unknown author'}
                </span>
              </p>

              {publishedDate && (
                <p className="mt-2 text-sm text-muted">Published {publishedDate}</p>
              )}

              <div className="my-8 border-t border-line" />

              <section aria-labelledby="about-story">
                <h2 id="about-story" className="font-serif text-2xl text-ink">
                  About this story
                </h2>

                <p className="mt-4 whitespace-pre-wrap break-words text-lg leading-relaxed text-muted">
                  {story.description}
                </p>
              </section>

              {/* Story metadata */}

              <dl className="mt-8 grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-line bg-white p-5">
                  <dt className="text-sm text-muted">Chapters</dt>

                  <dd className="mt-2 font-serif text-4xl text-plum">{story.chapterCount}</dd>
                </div>

                <div className="rounded-2xl border border-line bg-white p-5">
                  <dt className="text-sm text-muted">Endings</dt>

                  <dd className="mt-2 font-serif text-4xl text-plum">{story.endingCount}</dd>
                </div>
              </dl>

              {/* Reader integration point */}

              <section
                className="mt-8 rounded-2xl border border-line bg-lilac p-6"
                aria-labelledby="reading-title"
              >
                <h2 id="reading-title" className="font-serif text-2xl text-ink">
                  Ready to choose your path?
                </h2>

                <p className="mt-3 leading-relaxed text-muted">
                  Interactive reading is coming soon. You will be able to follow different choices
                  and discover multiple endings.
                </p>

                <div className="mt-5">
                  <ButtonLink to="/stories" variant="secondary">
                    Discover more stories
                  </ButtonLink>
                </div>
              </section>
            </div>
          </article>
        ) : (
          <EmptyState
            title="Story unavailable"
            description="This story could not be displayed."
            action={<ButtonLink to="/stories">Back to stories</ButtonLink>}
          />
        )}
      </div>
    </div>
  );
}
