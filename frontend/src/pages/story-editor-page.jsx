import { useCallback, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';

import { storiesApi } from '../api/stories.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { ChapterForm } from '../components/chapter-form.jsx';
import { ChoiceForm } from '../components/choice-form.jsx';
import { AuthorPreview } from '../components/author-preview.jsx';
import { ConfirmDialog } from '../components/confirm-dialog.jsx';
import { StoryValidation } from '../components/story-validation.jsx';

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
import { useI18n } from '../i18n/i18n-context.js';

const MAX_CHAPTERS = 30;
const MAX_CHOICES = 3;

function EditorStat({ label, value }) {
  const { t } = useI18n();
  return (
    <Card>
      <p className="text-sm font-medium text-muted">{t(label)}</p>
      <p className="mt-2 font-serif text-3xl text-plum">{value}</p>
    </Card>
  );
}

function ChapterList({
  chapters,
  selectedChapterId,
  startChapterId,
  published,
  disabled,
  onSelect,
  onCreate,
}) {
  const { t, tc } = useI18n();
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-serif text-2xl text-ink">{t('Chapters')}</h2>

        <span className="rounded-full bg-lilac px-3 py-1 text-sm font-medium text-plum">
          {published ? chapters.length : `${chapters.length} / ${MAX_CHAPTERS}`}
        </span>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-muted">
        {t('Explore the chapters that make up your story.')}
      </p>

      {!published && (
        <div className="mt-5">
          <Button
            className="w-full"
            onClick={onCreate}
            disabled={disabled || chapters.length >= MAX_CHAPTERS}
          >
            + {t('Add chapter')}
          </Button>

          {chapters.length >= MAX_CHAPTERS && (
            <p className="mt-2 text-sm text-muted">{t('You have reached the 30-chapter limit.')}</p>
          )}
        </div>
      )}

      {chapters.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line p-5 text-center">
          <p className="font-medium text-ink">{t('No chapters yet')}</p>

          <p className="mt-2 text-sm text-muted">{t('Your chapters will appear here.')}</p>
        </div>
      ) : (
        <div className="mt-6 space-y-3" role="group" aria-label={t('Story chapters')}>
          {chapters.map((chapter) => {
            const selected = chapter.id === selectedChapterId;

            const isStart = chapter.id === startChapterId;

            return (
              <button
                key={chapter.id}
                type="button"
                aria-pressed={selected}
                disabled={disabled}
                onClick={() => onSelect(chapter.id)}
                className={`min-h-16 w-full rounded-xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  selected ? 'border-plum bg-lilac' : 'border-line bg-surface hover:border-plum'
                }`}
              >
                <span className="block break-words font-semibold text-ink">
                  {tc(chapter.title)}
                </span>

                <span className="mt-2 flex flex-wrap gap-2">
                  {isStart && (
                    <span className="rounded-full bg-plum px-2 py-1 text-xs font-medium text-paper">
                      {t('Start chapter')}
                    </span>
                  )}

                  {chapter.isEnding && (
                    <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
                      {t('Ending')}
                    </span>
                  )}

                  {!isStart && !chapter.isEnding && (
                    <span className="text-xs text-muted">{t('Chapter')}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function ChoiceList({
  chapter,
  chapters,
  choices,
  published,
  disabled,
  onCreate,
  onEdit,
  onDelete,
  onSelectChapter,
}) {
  const { t, tc } = useI18n();
  const chapterChoices = choices
    .filter((choice) => choice.chapterId === chapter.id)
    .sort((first, second) => first.position - second.position);

  const availableTargets = chapters.filter(
    (item) =>
      item.id !== chapter.id &&
      !chapterChoices.some((choice) => choice.targetChapterId === item.id),
  );

  const canCreate =
    !chapter.isEnding && chapterChoices.length < MAX_CHOICES && availableTargets.length > 0;

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl text-ink">{t('Choices')}</h2>

        <span className="rounded-full bg-lilac px-3 py-1 text-sm font-medium text-plum">
          {chapterChoices.length} / {MAX_CHOICES}
        </span>
      </div>

      {chapter.isEnding ? (
        <p className="mt-4 text-sm leading-relaxed text-muted">
          {t('Ending chapters do not have outgoing choices.')}
        </p>
      ) : (
        <>
          {!published && (
            <div className="mt-5">
              <Button onClick={onCreate} disabled={disabled || !canCreate}>
                + {t('Add choice')}
              </Button>

              {chapterChoices.length >= MAX_CHOICES ? (
                <p className="mt-2 text-sm text-muted">
                  {t('This chapter has reached the 3-choice limit.')}
                </p>
              ) : availableTargets.length === 0 ? (
                <p className="mt-2 text-sm text-muted">
                  {t(
                    'Create and save another chapter first. Then return to this chapter and add a choice leading to it.',
                  )}
                </p>
              ) : null}
            </div>
          )}

          {chapterChoices.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-muted">
              {t('This chapter does not have any choices yet.')}
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {chapterChoices.map((choice) => {
                const target = chapters.find((item) => item.id === choice.targetChapterId);

                return (
                  <div key={choice.id} className="rounded-xl border border-line p-4">
                    <div className="flex items-start gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lilac font-semibold text-plum">
                        {choice.position}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="break-words font-medium text-ink">{tc(choice.label)}</p>

                        <p className="mt-2 break-words text-sm text-muted">
                          {t('Target: {title}', {
                            title: target?.title || t('Unavailable chapter'),
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {target && (
                        <Button
                          variant="secondary"
                          disabled={disabled}
                          onClick={() => onSelectChapter(target.id)}
                        >
                          {t('View target')}
                        </Button>
                      )}

                      {!published && (
                        <>
                          <Button
                            variant="secondary"
                            disabled={disabled}
                            onClick={() => onEdit(choice)}
                            aria-label={`${t('Edit')}: ${tc(choice.label)}`}
                          >
                            {t('Edit')}
                          </Button>

                          <Button
                            variant="danger"
                            disabled={disabled}
                            onClick={() => onDelete(choice)}
                            aria-label={`${t('Delete')}: ${tc(choice.label)}`}
                          >
                            {t('Delete')}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </Card>
  );
}

function ChapterContent({
  chapter,
  chapters,
  choices,
  startChapterId,
  published,
  disabled,
  onCreate,
  onEdit,
  onDelete,
  onSetStart,
  onCreateChoice,
  onEditChoice,
  onDeleteChoice,
  onSelectChapter,
}) {
  const { t, tc } = useI18n();
  if (!chapter) {
    return (
      <EmptyState
        title={t('Your story begins here')}
        description={
          published
            ? t('There are no available chapters to display.')
            : t('Create your first chapter to begin building your branching adventure.')
        }
        action={
          !published && (
            <Button onClick={onCreate} disabled={disabled}>
              {t('Create your first chapter')}
            </Button>
          )
        }
      />
    );
  }

  const isStart = chapter.id === startChapterId;

  return (
    <div className="min-w-0 space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-plum">{t('Chapter content')}</p>

          {!published && (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => onEdit(chapter)} disabled={disabled}>
                {t('Edit chapter')}
              </Button>

              <Button variant="danger" onClick={() => onDelete(chapter)} disabled={disabled}>
                {t('Delete chapter')}
              </Button>
            </div>
          )}
        </div>

        <h2 className="mt-3 break-words font-serif text-3xl text-ink">{tc(chapter.title)}</h2>

        <div className="mt-4 flex flex-wrap gap-2">
          {isStart && (
            <span className="rounded-full bg-plum px-3 py-1 text-sm font-medium text-paper">
              {t('Start chapter')}
            </span>
          )}

          {chapter.isEnding && (
            <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800">
              {t('Ending chapter')}
            </span>
          )}
        </div>

        {!published && (
          <div className="mt-4">
            <Button
              variant="secondary"
              disabled={disabled}
              onClick={() => onSetStart(isStart ? null : chapter.id)}
            >
              {isStart ? t('Clear start chapter') : t('Set as start chapter')}
            </Button>
          </div>
        )}

        {chapter.isEnding && (
          <div className="mt-4">
            <Alert variant="success">{t('This chapter is an ending.')}</Alert>
          </div>
        )}

        <div className="mt-6 whitespace-pre-wrap break-words leading-relaxed text-ink">
          {tc(chapter.body)}
        </div>
      </Card>

      <ChoiceList
        chapter={chapter}
        chapters={chapters}
        choices={choices}
        published={published}
        disabled={disabled}
        onCreate={onCreateChoice}
        onEdit={onEditChoice}
        onDelete={onDeleteChoice}
        onSelectChapter={onSelectChapter}
      />
    </div>
  );
}

function EditorWorkspace({ graph, onRefresh, refreshing, refreshError }) {
  const { t, tc } = useI18n();
  const { story, chapters, choices } = graph;

  const [selectedChapterId, setSelectedChapterId] = useState(null);

  const [formMode, setFormMode] = useState(null);
  const [editingChapter, setEditingChapter] = useState(null);
  const [editingChoice, setEditingChoice] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [settingStart, setSettingStart] = useState(false);
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [previewOpen, setPreviewOpen] = useState(false);
  // A passed check still counts after a look at the preview.
  const [checked, setChecked] = useState(null);
  const [publicationBusy, setPublicationBusy] = useState(false);

  const actionLock = useRef(false);

  const published = story.status === 'published';

  const busy = refreshing || Boolean(refreshError) || deleting || settingStart || publicationBusy;

  const selectedChapter =
    chapters.find((chapter) => chapter.id === selectedChapterId) ||
    chapters.find((chapter) => chapter.id === story.startChapterId) ||
    chapters[0] ||
    null;

  const endingCount = chapters.filter((chapter) => chapter.isEnding).length;

  const startChapter = chapters.find((chapter) => chapter.id === story.startChapterId);

  const editingChapterHasChoices = choices.some(
    (choice) => choice.chapterId === editingChapter?.id,
  );

  const chapterToDelete = deleteTarget?.type === 'chapter' ? deleteTarget.item : null;

  const incomingChoiceCount = chapterToDelete
    ? choices.filter((choice) => choice.targetChapterId === chapterToDelete.id).length
    : 0;

  const outgoingChoiceCount = chapterToDelete
    ? choices.filter((choice) => choice.chapterId === chapterToDelete.id).length
    : 0;

  function handlePublished() {
    setSuccessMessage('Your story was published successfully.');
    setActionError('');
    onRefresh();
  }

  function clearMessages() {
    setSuccessMessage('');
    setActionError('');
  }

  function canMutate() {
    return !published && !busy && !formMode && !deleteTarget && !previewOpen && !actionLock.current;
  }

  function openPreview() {
    if (busy || formMode || deleteTarget || actionLock.current) {
      return;
    }

    clearMessages();
    setPreviewOpen(true);
  }

  function closePreview() {
    setPreviewOpen(false);
  }

  function openCreateChapter() {
    if (!canMutate() || chapters.length >= MAX_CHAPTERS) {
      return;
    }

    clearMessages();
    setEditingChapter(null);
    setFormMode('create-chapter');
  }

  function openEditChapter(chapter) {
    if (!canMutate()) {
      return;
    }

    clearMessages();
    setEditingChapter(chapter);
    setFormMode('edit-chapter');
  }

  function openCreateChoice() {
    if (!canMutate() || !selectedChapter || selectedChapter.isEnding) {
      return;
    }

    const existingChoices = choices.filter((choice) => choice.chapterId === selectedChapter.id);

    if (existingChoices.length >= MAX_CHOICES) {
      return;
    }

    clearMessages();
    setEditingChoice(null);
    setFormMode('create-choice');
  }

  function openEditChoice(choice) {
    if (!canMutate()) {
      return;
    }

    clearMessages();
    setEditingChoice(choice);
    setFormMode('edit-choice');
  }

  function closeForm() {
    setFormMode(null);
    setEditingChapter(null);
    setEditingChoice(null);
  }

  function handleChapterSaved(savedChapter) {
    const creating = formMode === 'create-chapter';

    const savedTitle = savedChapter?.title || editingChapter?.title || t('Your chapter');

    if (savedChapter?.id) {
      setSelectedChapterId(savedChapter.id);
    }

    closeForm();

    setSuccessMessage(
      creating
        ? t('"{title}" was created successfully.', { title: savedTitle })
        : t('"{title}" was updated successfully.', { title: savedTitle }),
    );

    onRefresh();
  }

  function handleChoiceSaved(savedChoice) {
    const creating = formMode === 'create-choice';

    const savedLabel = savedChoice?.label || editingChoice?.label || t('Your choice');

    closeForm();

    setSuccessMessage(
      creating
        ? t('"{title}" was created successfully.', { title: savedLabel })
        : t('"{title}" was updated successfully.', { title: savedLabel }),
    );

    onRefresh();
  }

  async function handleSetStart(chapterId) {
    if (!canMutate()) {
      return;
    }

    actionLock.current = true;
    setSettingStart(true);
    clearMessages();

    try {
      await storiesApi.updateStory(story.id, {
        startChapterId: chapterId,
      });

      setSuccessMessage(
        chapterId
          ? 'Starting chapter updated successfully.'
          : 'Starting chapter cleared successfully.',
      );

      onRefresh();
    } catch (error) {
      setActionError(error.message || 'The starting chapter could not be updated.');
    } finally {
      actionLock.current = false;
      setSettingStart(false);
    }
  }

  function requestDelete(type, item) {
    if (!canMutate()) {
      return;
    }

    clearMessages();
    setDeleteError('');
    setDeleteTarget({ type, item });
  }

  function cancelDelete() {
    if (!actionLock.current) {
      setDeleteTarget(null);
      setDeleteError('');
    }
  }

  async function confirmDelete() {
    if (published || busy || !deleteTarget || actionLock.current) {
      return;
    }

    const { type, item } = deleteTarget;

    actionLock.current = true;
    setDeleting(true);
    setDeleteError('');

    try {
      if (type === 'chapter') {
        await storiesApi.deleteChapter(item.id);

        if (selectedChapter?.id === item.id) {
          setSelectedChapterId(null);
        }
      } else {
        await storiesApi.deleteChoice(item.id);
      }

      setDeleteTarget(null);

      setSuccessMessage(
        t('"{title}" was deleted successfully.', { title: item.title || item.label }),
      );

      onRefresh();
    } catch (error) {
      setDeleteError(
        error.message ||
          (type === 'chapter'
            ? t('The chapter could not be deleted.')
            : t('The choice could not be deleted.')),
      );
    } finally {
      actionLock.current = false;
      setDeleting(false);
    }
  }

  const deletingChapter = deleteTarget?.type === 'chapter';

  let deleteDescription;

  if (deleteTarget) {
    deleteDescription = deletingChapter
      ? [
          t('"{title}" will be permanently deleted.', { title: deleteTarget.item.title }),
          t('This will also remove {incoming} incoming and {outgoing} outgoing choices.', {
            incoming: incomingChoiceCount,
            outgoing: outgoingChoiceCount,
          }),
          deleteTarget.item.id === story.startChapterId
            ? t('Your story will no longer have a starting chapter.')
            : '',
          t('This action cannot be undone.'),
        ]
          .filter(Boolean)
          .join(' ')
      : [
          t('"{title}" will be permanently deleted.', { title: deleteTarget.item.label }),
          t('Remaining choices will be reordered automatically.'),
        ].join(' ');

    if (deleteError) {
      deleteDescription += ` ${t(deleteError)}`;
    }
  }

  const chapterFormOpen = formMode === 'create-chapter' || formMode === 'edit-chapter';

  const choiceFormOpen = formMode === 'create-choice' || formMode === 'edit-choice';

  if (previewOpen && !refreshError) {
    return <AuthorPreview graph={graph} onClose={closePreview} />;
  }

  return (
    <>
      <PageHeader
        eyebrow={t('Story editor')}
        title={tc(story.title)}
        description={tc(story.description)}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={story.status} />

            <Button
              variant="secondary"
              onClick={openPreview}
              disabled={busy || Boolean(formMode) || Boolean(deleteTarget)}
            >
              {t('Preview story')}
            </Button>
          </div>
        }
      />

      {published && (
        <div className="mb-6">
          <Alert variant="info" title={t('Published story')}>
            {t(
              'Published chapters and choices are locked. You can still edit story details from My Stories.',
            )}
          </Alert>
        </div>
      )}

      {successMessage && (
        <div className="mb-6">
          <Alert variant="success">{t(successMessage)}</Alert>
        </div>
      )}

      {actionError && (
        <div className="mb-6">
          <Alert variant="error">{t(actionError)}</Alert>
        </div>
      )}

      {refreshing && (
        <div className="mb-6">
          <Alert variant="info">{t('Refreshing story information...')}</Alert>
        </div>
      )}

      {refreshError && (
        <div className="mb-6">
          <ErrorState
            title={t('Story information could not be refreshed')}
            message={refreshError.message}
            onRetry={onRefresh}
          />
        </div>
      )}

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <EditorStat label="Chapters" value={chapters.length} />

        <EditorStat label="Choices" value={choices.length} />

        <EditorStat label="Endings" value={endingCount} />

        <EditorStat label="Start chapter" value={startChapter ? t('Set') : t('Not set')} />
      </div>

      {!published && !startChapter && (
        <div className="mb-8">
          <Alert variant="warning">{t('Your story does not have a starting chapter yet.')}</Alert>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <aside className="min-w-0">
          <ChapterList
            chapters={chapters}
            selectedChapterId={selectedChapter?.id}
            startChapterId={story.startChapterId}
            published={published}
            disabled={busy || Boolean(formMode) || Boolean(deleteTarget)}
            onSelect={setSelectedChapterId}
            onCreate={openCreateChapter}
          />

          <div className="mt-6">
            <StoryValidation
              key={JSON.stringify([graph, formMode])}
              graph={graph}
              initialResult={checked?.graph === graph ? checked.result : null}
              onResult={(result) => setChecked({ graph, result })}
              disabled={
                refreshing ||
                Boolean(refreshError) ||
                deleting ||
                settingStart ||
                Boolean(formMode) ||
                Boolean(deleteTarget)
              }
              onSelectChapter={setSelectedChapterId}
              onPublished={handlePublished}
              onBusyChange={setPublicationBusy}
            />
          </div>
        </aside>

        <section
          className="min-w-0"
          aria-label={t('Selected chapter')}
          aria-busy={refreshing || settingStart}
        >
          {chapterFormOpen && !published ? (
            <ChapterForm
              key={editingChapter?.id || 'new-chapter'}
              storyId={story.id}
              chapter={editingChapter}
              hasChoices={editingChapterHasChoices}
              onSaved={handleChapterSaved}
              onCancel={closeForm}
            />
          ) : choiceFormOpen && selectedChapter && !published ? (
            <ChoiceForm
              key={editingChoice?.id || 'new-choice'}
              chapter={selectedChapter}
              choice={editingChoice}
              chapters={chapters}
              choices={choices}
              onSaved={handleChoiceSaved}
              onCancel={closeForm}
            />
          ) : (
            <ChapterContent
              chapter={selectedChapter}
              chapters={chapters}
              choices={choices}
              startChapterId={story.startChapterId}
              published={published}
              disabled={busy || Boolean(deleteTarget)}
              onCreate={openCreateChapter}
              onEdit={openEditChapter}
              onDelete={(chapter) => requestDelete('chapter', chapter)}
              onSetStart={handleSetStart}
              onCreateChoice={openCreateChoice}
              onEditChoice={openEditChoice}
              onDeleteChoice={(choice) => requestDelete('choice', choice)}
              onSelectChapter={setSelectedChapterId}
            />
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deletingChapter ? t('Delete this chapter?') : t('Delete this choice?')}
        description={deleteDescription}
        confirmLabel={deletingChapter ? t('Delete chapter') : t('Delete choice')}
        cancelLabel={deletingChapter ? t('Keep chapter') : t('Keep choice')}
        variant="danger"
        pending={deleting}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </>
  );
}

function StoryEditorContent({ storyId }) {
  const { t } = useI18n();
  const loadEditor = useCallback((signal) => storiesApi.getEditor(storyId, { signal }), [storyId]);

  const editorQuery = useApiQuery(loadEditor);

  const [previousGraph, setPreviousGraph] = useState(null);

  if (editorQuery.data && editorQuery.data !== previousGraph) {
    setPreviousGraph(editorQuery.data);
  }

  const graph = editorQuery.data || previousGraph;

  if (editorQuery.error?.status === 404) {
    return (
      <EmptyState
        title={t('Story not found')}
        description={t('This story does not exist or you do not have access to it.')}
        action={<ButtonLink to="/my-stories">{t('Return to my stories')}</ButtonLink>}
      />
    );
  }

  if (graph) {
    return (
      <EditorWorkspace
        graph={graph}
        onRefresh={editorQuery.retry}
        refreshing={editorQuery.loading}
        refreshError={editorQuery.error}
      />
    );
  }

  if (editorQuery.loading) {
    return <LoadingState message={t('Loading your story editor...')} />;
  }

  if (editorQuery.error) {
    return (
      <ErrorState
        title={t('Story editor could not be loaded')}
        message={editorQuery.error.message}
        onRetry={editorQuery.retry}
      />
    );
  }

  return (
    <EmptyState
      title={t('Story unavailable')}
      description={t('No story information was returned.')}
    />
  );
}

export function StoryEditorPage() {
  const { storyId } = useParams();
  const { t } = useI18n();

  return (
    <div className="page-width py-10 sm:py-16">
      <div className="mb-6">
        <ButtonLink to="/my-stories" variant="secondary">
          {'\u2190'} {t('Back to my stories')}
        </ButtonLink>
      </div>

      <StoryEditorContent key={storyId} storyId={storyId} />
    </div>
  );
}
