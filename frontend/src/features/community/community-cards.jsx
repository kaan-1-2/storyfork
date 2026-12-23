import { Link } from 'react-router-dom';
import { useI18n } from '../../i18n/i18n-context.js';
import { Button, Card } from '../../components/ui.jsx';
import { communityPath } from './community-state.js';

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
  const { t, tc } = useI18n();
  const readable = part.status === 'published' && openingAvailable;
  const title = !openingAvailable
    ? t('Unavailable continuation')
    : readable
      ? tc(part.title)
      : part.status === 'hidden'
        ? t('Hidden continuation')
        : t('Removed continuation');
  return (
    <Card className={current ? 'border-plum/40' : ''} aria-current={current ? 'step' : undefined}>
      <div className="flex flex-wrap items-center gap-3">
        <p className="eyebrow">
          {t('Part {depth}', { depth: part.depth })} {current && ` / ${t('You are here')}`}
        </p>
        {part.isEnding && (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-950">
            {t('Ending')}
          </span>
        )}
        {!readable && (
          <span className="rounded-full bg-lilac px-3 py-1 text-sm text-plum">
            {!openingAvailable
              ? t('Unavailable')
              : part.status === 'hidden'
                ? t('Hidden')
                : t('Removed')}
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
      <p className="mt-2 text-sm text-muted">
        {t('By {author}', { author: part.author.displayName })}
      </p>
      {readable ? (
        <p
          className={`mt-5 whitespace-pre-wrap break-words font-serif text-lg leading-8 [overflow-wrap:anywhere] ${full ? '' : 'line-clamp-3'}`}
        >
          {tc(part.body)}
        </p>
      ) : (
        <p className="mt-5 leading-relaxed text-muted">
          {!openingAvailable
            ? t('This opening is unavailable. Its contribution text is not shown.')
            : part.status === 'hidden'
              ? t('This text is hidden by moderation.')
              : t('The author removed this text.')}{' '}
          {t('Its place in the story and later continuations are preserved.')}
        </p>
      )}
      {readable && part.hasChildren && (
        <p className="mt-5 text-sm text-muted">
          {t('Editing is locked because a continuation has already been written.')}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {openingAvailable && (!full || !current) && (
          <Link
            className="button button-secondary"
            to={communityPath(storyId, part.id)}
            aria-label={`${full ? t('Branch from here') : t('Read this path')}: ${title}`}
          >
            {full ? t('Branch from here') : t('Read this path')}
          </Link>
        )}
        {onEdit && part.canEdit && (
          <Button variant="secondary" disabled={managingDisabled} onClick={() => onEdit(part)}>
            {t('Edit my part')}
          </Button>
        )}
        {onDelete && part.canDelete && (
          <Button
            variant="danger"
            disabled={managingDisabled}
            onClick={() => onDelete(part)}
            aria-label={t('Delete my part: {title}', { title })}
          >
            {t('Delete my part')}
          </Button>
        )}
      </div>
    </Card>
  );
}
