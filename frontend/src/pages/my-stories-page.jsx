import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { storiesApi } from '../api/stories.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { ConfirmDialog } from '../components/confirm-dialog.jsx';
import { Pagination } from '../components/pagination.jsx';
import { StoryMetadataForm } from '../components/story-metadata-form.jsx';
import { StoryStatistics } from '../features/personal/story-statistics.jsx';

import {
  Alert,
  Button,
  ButtonLink,
  Card,
  PageHeader,
  StatusBadge,
  LoadingState,
  EmptyState,
  ErrorState,
} from '../components/ui.jsx';
import { coverOf } from '../components/story-cover.js';
import { useI18n } from '../i18n/i18n-context.js';
import { getLocale } from '../i18n/translate.js';

const PAGE_SIZE = 12;

const STATUS_FILTERS = [
  { value: '', label: 'All stories' },
  { value: 'draft', label: 'Drafts' },
  { value: 'published', label: 'Published' },
];

function readPage(value) {
  const page = Number(value);

  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

function formatDate(value) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(getLocale(), {
    dateStyle: 'medium',
  }).format(date);
}

function AuthorStoryCard({ story, genres, covers, onDelete, onEdit }) {
  const { t, tc } = useI18n();
  const genre = genres.find((item) => item.key === story.genre);

  const cover = coverOf(story, covers);

  const updatedDate = formatDate(story.updatedAt);
  const published = story.status === 'published';
  const storyId = encodeURIComponent(story.id);

  return (
    <Card>
      <div className="flex flex-col gap-5 sm:flex-row">
        <div className="w-full shrink-0 overflow-hidden rounded-xl bg-lilac sm:w-32">
          {cover ? (
            <img
              src={cover}
              alt=""
              loading="lazy"
              decoding="async"
              className="aspect-[4/5] max-h-64 w-full object-cover"
            />
          ) : (
            <div
              className="flex aspect-[4/5] max-h-64 flex-col items-center justify-center gap-2 text-plum"
              aria-hidden="true"
            >
              <img src="/logo.svg" alt="" className="h-16 w-16" />

              <span className="text-xs font-semibold uppercase tracking-widest">StoryFork</span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <StatusBadge status={story.status} />

          <h2 className="mt-3 break-words font-serif text-2xl text-ink sm:text-3xl">
            {tc(story.title)}
          </h2>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>{genre ? t(genre.label) : story.genre}</span>

            {updatedDate && (
              <>
                <span aria-hidden="true">{'\u00b7'}</span>
                <span>{t('Updated {date}', { date: updatedDate })}</span>
              </>
            )}
          </div>

          <p className="mt-4 line-clamp-3 break-words leading-relaxed text-muted">
            {tc(story.description)}
          </p>

          {published && (
            <p className="mt-3 text-sm text-muted">
              {t('Published story content is locked. Story details can still be edited.')}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <ButtonLink to={`/editor/${storyId}`}>
          {published ? t('View editor') : t('Open editor')}
        </ButtonLink>

        <Button
          variant="secondary"
          onClick={() => onEdit(story)}
          aria-label={`${t('Edit details')}: ${tc(story.title)}`}
        >
          {t('Edit details')}
        </Button>

        {published && (
          <ButtonLink to={`/stories/${storyId}`} variant="secondary">
            {t('View story')}
          </ButtonLink>
        )}

        <div className="sm:ml-auto">
          <Button
            variant="danger"
            onClick={() => onDelete(story)}
            aria-label={`${t('Delete story')}: ${tc(story.title)}`}
          >
            {t('Delete story')}
          </Button>
        </div>
      </div>
      <StoryStatistics storyId={story.id} />
    </Card>
  );
}

export function MyStoriesPage() {
  const { t, tc } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();

  const [formMode, setFormMode] = useState(null);
  const [editingStory, setEditingStory] = useState(null);

  const [selectedStory, setSelectedStory] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const deleteLock = useRef(false);

  const rawStatus = searchParams.get('status') || '';

  const status = ['draft', 'published'].includes(rawStatus) ? rawStatus : '';

  const page = readPage(searchParams.get('page'));

  const loadCatalogue = useCallback((signal) => storiesApi.getCatalogue({ signal }), []);

  const loadStories = useCallback(
    (signal) =>
      storiesApi.listMyStories(
        {
          status,
          page,
          pageSize: PAGE_SIZE,
        },
        { signal },
      ),
    [status, page],
  );

  const catalogueQuery = useApiQuery(loadCatalogue);
  const storiesQuery = useApiQuery(loadStories);

  const genres = catalogueQuery.data?.genres ?? [];
  const covers = catalogueQuery.data?.covers ?? [];

  const stories = storiesQuery.data?.data ?? [];
  const pagination = storiesQuery.data?.pagination;

  const loading = catalogueQuery.loading || storiesQuery.loading;

  const error = catalogueQuery.error || storiesQuery.error;

  useEffect(() => {
    if (!pagination) {
      return;
    }

    const lastPage = Math.max(1, pagination.totalPages);

    if (page > lastPage) {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);

          if (lastPage === 1) {
            next.delete('page');
          } else {
            next.set('page', String(lastPage));
          }

          return next;
        },
        { replace: true },
      );
    }
  }, [pagination, page, setSearchParams]);

  function changeStatus(nextStatus) {
    const next = new URLSearchParams();

    if (nextStatus) {
      next.set('status', nextStatus);
    }

    setSearchParams(next);
  }

  function changePage(nextPage) {
    if (!Number.isSafeInteger(nextPage) || nextPage < 1) {
      return;
    }

    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);

      if (nextPage === 1) {
        next.delete('page');
      } else {
        next.set('page', String(nextPage));
      }

      return next;
    });
  }

  function retry() {
    catalogueQuery.retry();
    storiesQuery.retry();
  }

  function openCreateForm() {
    setSuccessMessage('');
    setEditingStory(null);
    setFormMode('create');
  }

  function openEditForm(story) {
    setSuccessMessage('');
    setEditingStory(story);
    setFormMode('edit');
  }

  function closeForm() {
    setFormMode(null);
    setEditingStory(null);
  }

  function handleStorySaved(savedStory) {
    const creating = formMode === 'create';

    const savedTitle = savedStory?.title || editingStory?.title || t('Your story');

    closeForm();

    setSuccessMessage(
      creating
        ? t('"{title}" was created successfully.', { title: savedTitle })
        : t('"{title}" was updated successfully.', { title: savedTitle }),
    );

    if (creating) {
      setSearchParams(new URLSearchParams({ status: 'draft' }));
    } else {
      setSearchParams((previous) => {
        const next = new URLSearchParams(previous);
        next.delete('page');
        return next;
      });
    }

    storiesQuery.retry();
  }

  function requestDelete(story) {
    setDeleteError('');
    setSuccessMessage('');
    setSelectedStory(story);
  }

  function cancelDelete() {
    if (!deleteLock.current) {
      setSelectedStory(null);
      setDeleteError('');
    }
  }

  async function confirmDelete() {
    if (!selectedStory || deleteLock.current) {
      return;
    }

    const story = selectedStory;

    deleteLock.current = true;
    setDeleting(true);
    setDeleteError('');

    try {
      await storiesApi.deleteStory(story.id);

      setSelectedStory(null);

      setSuccessMessage(t('"{title}" was deleted successfully.', { title: tc(story.title) }));

      storiesQuery.retry();
    } catch (requestError) {
      setDeleteError(requestError.message || 'The story could not be deleted. Please try again.');
    } finally {
      deleteLock.current = false;
      setDeleting(false);
    }
  }

  return (
    <div className="page-width py-10 sm:py-16">
      <PageHeader
        eyebrow={t('Your writing space')}
        title={t('My stories')}
        description={t(
          'Manage your drafts and published adventures. Every great story starts with a single choice.',
        )}
        actions={
          !formMode && (
            <Button
              onClick={openCreateForm}
              disabled={
                catalogueQuery.loading || Boolean(catalogueQuery.error) || !catalogueQuery.data
              }
            >
              + {t('Create story')}
            </Button>
          )
        }
      />

      {successMessage && (
        <div className="mb-6">
          <Alert variant="success">{t(successMessage)}</Alert>
        </div>
      )}

      {formMode ? (
        <StoryMetadataForm
          key={editingStory?.id || 'new-story'}
          story={editingStory}
          genres={genres}
          covers={covers}
          onSaved={handleStorySaved}
          onCancel={closeForm}
        />
      ) : (
        <>
          <section className="mb-8 rounded-2xl border border-line bg-lilac p-5 sm:p-6">
            <h2 className="font-serif text-2xl text-ink">{t('Start a new adventure')}</h2>

            <p className="mt-2 leading-relaxed text-muted">
              {t('Create a branching story and let readers discover different paths and endings.')}
            </p>
          </section>

          <div
            className="mb-8 flex flex-wrap gap-3"
            role="group"
            aria-label={t('Filter stories by status')}
          >
            {STATUS_FILTERS.map((filter) => (
              <Button
                key={filter.value}
                variant={status === filter.value ? 'primary' : 'secondary'}
                aria-pressed={status === filter.value}
                onClick={() => changeStatus(filter.value)}
              >
                {t(filter.label)}
              </Button>
            ))}
          </div>

          <section aria-labelledby="my-stories-title" aria-busy={loading}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 id="my-stories-title" className="font-serif text-2xl text-ink">
                {status === 'draft'
                  ? t('Your drafts')
                  : status === 'published'
                    ? t('Published stories')
                    : t('Your stories')}
              </h2>

              <p className="text-sm text-muted" aria-live="polite">
                {!loading &&
                  !error &&
                  pagination &&
                  (pagination.total === 1
                    ? t('1 story')
                    : t('{count} stories', { count: pagination.total }))}
              </p>
            </div>

            {loading ? (
              <LoadingState message={t('Loading your stories...')} />
            ) : error ? (
              <ErrorState
                title={t('Your stories could not be loaded')}
                message={error.message}
                onRetry={retry}
              />
            ) : pagination && page > Math.max(1, pagination.totalPages) ? (
              <LoadingState message={t('Finding the available page...')} />
            ) : stories.length === 0 ? (
              <EmptyState
                title={
                  status === 'draft'
                    ? t('No drafts yet')
                    : status === 'published'
                      ? t('No published stories yet')
                      : t('Your writing journey starts here')
                }
                description={
                  status
                    ? t('There are no stories with this status.')
                    : t('Your stories will appear here once you create them.')
                }
                action={
                  status === 'published' ? (
                    <Button variant="secondary" onClick={() => changeStatus('')}>
                      {t('View all stories')}
                    </Button>
                  ) : (
                    <Button onClick={openCreateForm}>{t('Create your first story')}</Button>
                  )
                }
              />
            ) : (
              <>
                <div className="grid gap-5">
                  {stories.map((story) => (
                    <AuthorStoryCard
                      key={story.id}
                      story={story}
                      genres={genres}
                      covers={covers}
                      onDelete={requestDelete}
                      onEdit={openEditForm}
                    />
                  ))}
                </div>

                {pagination && (
                  <Pagination
                    page={pagination.page}
                    totalPages={pagination.totalPages}
                    total={pagination.total}
                    onPageChange={changePage}
                    disabled={loading}
                  />
                )}
              </>
            )}
          </section>
        </>
      )}

      <ConfirmDialog
        open={Boolean(selectedStory)}
        title={t('Delete this story?')}
        description={
          selectedStory
            ? [
                t('"{title}" will be removed from your stories.', { title: selectedStory.title }),
                selectedStory.status === 'published'
                  ? t('It will also become unavailable to readers.')
                  : '',
                t('This action cannot be undone.'),
                deleteError ? t(deleteError) : '',
              ]
                .filter(Boolean)
                .join(' ')
            : undefined
        }
        confirmLabel={t('Delete story')}
        cancelLabel={t('Keep story')}
        variant="danger"
        pending={deleting}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </div>
  );
}
