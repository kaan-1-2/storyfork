import { Link } from 'react-router-dom';
import { coverOf } from './story-cover.js';
import { useI18n } from '../i18n/i18n-context.js';

export function StoryCard({ story, genres = [], covers = [], to, actionLabel, meta }) {
  const { t, tc } = useI18n();
  const genre = genres.find((item) => item.key === story.genre);
  const label = actionLabel ?? t('Explore story');

  const cover = coverOf(story, covers);

  const storyPath = to || `/stories/${encodeURIComponent(story.id)}`;

  return (
    <article className="story-card group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[16/10] overflow-hidden bg-lilac">
        {cover ? (
          <img
            src={cover}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div
            className="flex h-full flex-col items-center justify-center gap-3 bg-lilac p-6 text-center text-plum"
            aria-hidden="true"
          >
            <img src="/logo.svg" alt="" className="h-20 w-20" />

            <span className="text-xs font-semibold uppercase tracking-[0.25em]">StoryFork</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-plum">
          {genre ? t(genre.label) : story.genre}
        </p>

        <h3 className="mt-3 break-words font-serif text-2xl leading-tight text-ink">
          <Link
            to={storyPath}
            className="rounded-sm hover:text-plum hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum"
          >
            {tc(story.title)}
          </Link>
        </h3>

        <p className="mt-2 break-words text-sm text-muted">
          {t('By {author}', { author: story.author?.displayName || t('Unknown author') })}
        </p>

        <p className="mt-4 line-clamp-3 break-words text-sm leading-relaxed text-muted">
          {tc(story.description)}
        </p>

        <div className="mt-auto pt-6">
          <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
            <Link
              to={storyPath}
              aria-label={`${label}: ${tc(story.title)}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-plum hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum"
            >
              {label}
              <span aria-hidden="true">{'\u2192'}</span>
            </Link>

            {meta && <span className="text-xs font-semibold text-muted">{meta}</span>}
          </div>
        </div>
      </div>
    </article>
  );
}
