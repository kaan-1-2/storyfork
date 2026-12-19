import { Link } from 'react-router-dom';

export function StoryCard({ story, genres = [], covers = [] }) {
  const genre = genres.find((item) => item.key === story.genre);

  const cover = covers.find((item) => item.key === story.coverKey);

  const storyPath = `/stories/${encodeURIComponent(story.id)}`;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative aspect-[16/10] overflow-hidden bg-lilac">
        {cover ? (
          <img
            src={cover.url}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="flex h-full flex-col items-center justify-center gap-3 bg-lilac p-6 text-center text-plum"
            aria-hidden="true"
          >
            <span className="font-serif text-6xl">Y</span>

            <span className="text-xs font-semibold uppercase tracking-[0.25em]">StoryFork</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-plum">
          {genre?.label || story.genre}
        </p>

        <h3 className="mt-3 break-words font-serif text-2xl leading-tight text-ink">
          <Link
            to={storyPath}
            className="rounded-sm hover:text-plum hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum"
          >
            {story.title}
          </Link>
        </h3>

        <p className="mt-2 break-words text-sm text-muted">
          By {story.author?.displayName || 'Unknown author'}
        </p>

        <p className="mt-4 line-clamp-3 break-words text-sm leading-relaxed text-muted">
          {story.description}
        </p>

        <div className="mt-auto pt-6">
          <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
            <Link
              to={storyPath}
              aria-label={`Explore story: ${story.title}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-plum hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum"
            >
              Explore story
              <span aria-hidden="true">{'\u2192'}</span>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
