import { Link } from 'react-router-dom';
import { Button, Card } from '../../components/ui.jsx';
import { communityPath } from './community-state.js';

export function CommunityStoryCard({ story, genres, covers }) {
  const genre = genres.find((item) => item.key === story.genre);
  const cover = covers.find((item) => item.key === story.coverKey);
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      {cover && (
        <img
          src={cover.url}
          alt=""
          loading="lazy"
          className="mb-5 aspect-[16/10] w-full rounded-xl object-cover"
        />
      )}
      <p className="eyebrow">{genre?.label || story.genre}</p>
      <h3 className="mt-3 break-words font-serif text-2xl">
        <Link className="hover:text-plum hover:underline" to={communityPath(story.id)}>
          {story.title}
        </Link>
      </h3>
      <p className="mt-2 text-sm text-muted">Opening by {story.author.displayName}</p>
      <p className="mt-4 line-clamp-3 leading-relaxed text-muted">{story.description}</p>
      <div className="mt-auto pt-6">
        <p className="mb-3 text-sm text-muted">
          {story.partCount} {story.partCount === 1 ? 'continuation' : 'continuations'}
        </p>
        <Link
          className="button button-secondary"
          to={communityPath(story.id)}
          aria-label={`Read together: ${story.title}`}
        >
          Read the opening <span aria-hidden="true">→</span>
        </Link>
      </div>
    </Card>
  );
}

export function PartCard({
  part,
  storyId,
  full = false,
  current = false,
  onEdit,
  onDelete,
  managingDisabled = false,
  openingAvailable = true,
}) {
  const readable = part.status === 'published' && openingAvailable;
  const title = !openingAvailable
    ? 'Unavailable continuation'
    : readable
      ? part.title
      : part.status === 'hidden'
        ? 'Hidden continuation'
        : 'Removed continuation';
  return (
    <Card className={current ? 'border-plum/40' : ''} aria-current={current ? 'step' : undefined}>
      <div className="flex flex-wrap items-center gap-3">
        <p className="eyebrow">
          Part {part.depth} {current && ' / You are here'}
        </p>
        {part.isEnding && (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-950">
            Ending
          </span>
        )}
        {!readable && (
          <span className="rounded-full bg-lilac px-3 py-1 text-sm text-plum">
            {!openingAvailable ? 'Unavailable' : part.status === 'hidden' ? 'Hidden' : 'Removed'}
          </span>
        )}
      </div>
      <h3 className="mt-3 break-words font-serif text-2xl sm:text-3xl">
        {full || !openingAvailable ? (
          title
        ) : (
          <Link className="hover:text-plum hover:underline" to={communityPath(storyId, part.id)}>
            {title}
          </Link>
        )}
      </h3>
      <p className="mt-2 text-sm text-muted">By {part.author.displayName}</p>
      {readable ? (
        <p
          className={`mt-5 whitespace-pre-wrap break-words font-serif text-lg leading-8 [overflow-wrap:anywhere] ${full ? '' : 'line-clamp-3'}`}
        >
          {part.body}
        </p>
      ) : (
        <p className="mt-5 leading-relaxed text-muted">
          {!openingAvailable
            ? 'This opening is unavailable. Its contribution text is not shown.'
            : part.status === 'hidden'
              ? 'This text is hidden by moderation.'
              : 'The author removed this text.'}{' '}
          Its place in the story and later continuations are preserved.
        </p>
      )}
      {readable && part.hasChildren && (
        <p className="mt-5 text-sm text-muted">
          Editing is locked because a continuation has already been written.
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {openingAvailable && (!full || !current) && (
          <Link
            className="button button-secondary"
            to={communityPath(storyId, part.id)}
            aria-label={`Read path: ${title}`}
          >
            {full ? 'Branch from here' : 'Read this path'}
          </Link>
        )}
        {onEdit && part.canEdit && (
          <Button variant="secondary" disabled={managingDisabled} onClick={() => onEdit(part)}>
            Edit my part
          </Button>
        )}
        {onDelete && part.canDelete && (
          <Button
            variant="danger"
            disabled={managingDisabled}
            onClick={() => onDelete(part)}
            aria-label={`Delete my part: ${title}`}
          >
            Delete my part
          </Button>
        )}
      </div>
    </Card>
  );
}
