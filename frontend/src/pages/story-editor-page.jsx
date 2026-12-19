import { useCallback, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';

import { storiesApi } from '../api/stories.js';
import { useApiQuery } from '../hooks/use-api-query.js';
import { ChapterForm } from '../components/chapter-form.jsx';
import { ConfirmDialog } from '../components/confirm-dialog.jsx';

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

const MAX_CHAPTERS = 30;

function EditorStat({ label, value }) {
  return (
    <Card>
      <p className="text-sm font-medium text-muted">{label}</p>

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
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-serif text-2xl text-ink">Chapters</h2>

        <span className="rounded-full bg-lilac px-3 py-1 text-sm font-medium text-plum">
          {chapters.length} / {MAX_CHAPTERS}
        </span>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-muted">
        Explore the chapters that make up your story.
      </p>

      {!published && (
        <div className="mt-5">
          <Button
            className="w-full"
            onClick={onCreate}
            disabled={disabled || chapters.length >= MAX_CHAPTERS}
          >
            + Add chapter
          </Button>

          {chapters.length >= MAX_CHAPTERS && (
            <p className="mt-2 text-sm text-muted">You have reached the 30-chapter limit.</p>
          )}
        </div>
      )}

      {chapters.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line p-5 text-center">
          <p className="font-medium text-ink">No chapters yet</p>

          <p className="mt-2 text-sm text-muted">Your chapters will appear here.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-3" role="group" aria-label="Story chapters">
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
                  selected ? 'border-plum bg-lilac' : 'border-line bg-white hover:border-plum'
                }`}
              >
                <span className="block break-words font-semibold text-ink">{chapter.title}</span>

                <span className="mt-2 flex flex-wrap gap-2">
                  {isStart && (
                    <span className="rounded-full bg-plum px-2 py-1 text-xs font-medium text-white">
                      Start chapter
                    </span>
                  )}

                  {chapter.isEnding && (
                    <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
                      Ending
                    </span>
                  )}

                  {!isStart && !chapter.isEnding && (
                    <span className="text-xs text-muted">Chapter</span>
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

function ChapterContent({
  chapter,
  chapters,
  choices,
  published,
  disabled,
  onCreate,
  onEdit,
  onDelete,
}) {
  if (!chapter) {
    return (
      <EmptyState
        title="Your story begins here"
        description={
          published
            ? 'There are no available chapters to display.'
            : 'Create your first chapter to begin building your branching adventure.'
        }
        action={
          !published && (
            <Button onClick={onCreate} disabled={disabled}>
              Create your first chapter
            </Button>
          )
        }
      />
    );
  }

  const chapterChoices = choices
    .filter((choice) => choice.chapterId === chapter.id)
    .sort((first, second) => first.position - second.position);

  return (
    <div className="min-w-0 space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-plum">Chapter content</p>

          {!published && (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => onEdit(chapter)} disabled={disabled}>
                Edit chapter
              </Button>

              <Button variant="danger" onClick={() => onDelete(chapter)} disabled={disabled}>
                Delete chapter
              </Button>
            </div>
          )}
        </div>

        <h2 className="mt-3 break-words font-serif text-3xl text-ink">{chapter.title}</h2>

        {chapter.isEnding && (
          <div className="mt-4">
            <Alert variant="success">This chapter is an ending.</Alert>
          </div>
        )}

        <div className="mt-6 whitespace-pre-wrap break-words leading-relaxed text-ink">
          {chapter.body}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif text-2xl text-ink">Choices</h2>

          <span className="text-sm text-muted">{chapterChoices.length} / 3</span>
        </div>

        {chapter.isEnding ? (
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Ending chapters do not have outgoing choices.
          </p>
        ) : chapterChoices.length === 0 ? (
          <p className="mt-4 text-sm leading-relaxed text-muted">
            This chapter does not have any choices yet.
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {chapterChoices.map((choice) => {
              const target = chapters.find((item) => item.id === choice.targetChapterId);

              return (
                <div key={choice.id} className="rounded-xl border border-line p-4">
                  <p className="break-words font-medium text-ink">
                    {choice.position}. {choice.label}
                  </p>

                  <p className="mt-2 break-words text-sm text-muted">
                    Target: {target?.title || 'Unavailable chapter'}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function EditorWorkspace({ graph, onRefresh, refreshing, refreshError }) {
  const { story, chapters, choices } = graph;

  const [selectedChapterId, setSelectedChapterId] = useState(null);

  const [formMode, setFormMode] = useState(null);
  const [editingChapter, setEditingChapter] = useState(null);

  const [chapterToDelete, setChapterToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const deleteLock = useRef(false);

  const published = story.status === 'published';

  const busy = refreshing || Boolean(refreshError) || deleting;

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

  const incomingChoiceCount = chapterToDelete
    ? choices.filter((choice) => choice.targetChapterId === chapterToDelete.id).length
    : 0;

  const outgoingChoiceCount = chapterToDelete
    ? choices.filter((choice) => choice.chapterId === chapterToDelete.id).length
    : 0;

  function openCreateForm() {
    if (published || busy || formMode || chapters.length >= MAX_CHAPTERS) {
      return;
    }

    setSuccessMessage('');
    setEditingChapter(null);
    setFormMode('create');
  }

  function openEditForm(chapter) {
    if (published || busy || formMode) {
      return;
    }

    setSuccessMessage('');
    setEditingChapter(chapter);
    setFormMode('edit');
  }

  function closeForm() {
    setFormMode(null);
    setEditingChapter(null);
  }

  function handleChapterSaved(savedChapter) {
    const creating = formMode === 'create';

    const savedTitle = savedChapter?.title || editingChapter?.title || 'Your chapter';

    if (savedChapter?.id) {
      setSelectedChapterId(savedChapter.id);
    }

    closeForm();

    setSuccessMessage(
      creating
        ? `"${savedTitle}" was created successfully.`
        : `"${savedTitle}" was updated successfully.`,
    );

    onRefresh();
  }

  function requestDelete(chapter) {
    if (published || busy || formMode) {
      return;
    }

    setSuccessMessage('');
    setDeleteError('');
    setChapterToDelete(chapter);
  }

  function cancelDelete() {
    if (!deleteLock.current) {
      setChapterToDelete(null);
      setDeleteError('');
    }
  }

  async function confirmDelete() {
    if (published || !chapterToDelete || deleteLock.current) {
      return;
    }

    const chapter = chapterToDelete;

    deleteLock.current = true;
    setDeleting(true);
    setDeleteError('');

    try {
      await storiesApi.deleteChapter(chapter.id);

      setChapterToDelete(null);

      if (selectedChapter?.id === chapter.id) {
        setSelectedChapterId(null);
      }

      setSuccessMessage(`"${chapter.title}" was deleted successfully.`);

      onRefresh();
    } catch (error) {
      setDeleteError(error.message || 'The chapter could not be deleted.');
    } finally {
      deleteLock.current = false;
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Story editor"
        title={story.title}
        description={story.description}
        actions={<StatusBadge status={story.status} />}
      />

      {published && (
        <div className="mb-6">
          <Alert variant="info" title="Published story">
            Published chapters and choices are locked. You can still edit story details from My
            Stories.
          </Alert>
        </div>
      )}

      {successMessage && (
        <div className="mb-6">
          <Alert variant="success">{successMessage}</Alert>
        </div>
      )}

      {refreshing && (
        <div className="mb-6">
          <Alert variant="info">Refreshing story information...</Alert>
        </div>
      )}

      {refreshError && (
        <div className="mb-6">
          <ErrorState
            title="Story information could not be refreshed"
            message={refreshError.message}
            onRetry={onRefresh}
          />
        </div>
      )}

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <EditorStat label="Chapters" value={chapters.length} />

        <EditorStat label="Choices" value={choices.length} />

        <EditorStat label="Endings" value={endingCount} />

        <EditorStat label="Start chapter" value={startChapter ? 'Set' : 'Not set'} />
      </div>

      {!published && !startChapter && (
        <div className="mb-8">
          <Alert variant="warning">Your story does not have a starting chapter yet.</Alert>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <aside className="min-w-0">
          <ChapterList
            chapters={chapters}
            selectedChapterId={selectedChapter?.id}
            startChapterId={story.startChapterId}
            published={published}
            disabled={busy || Boolean(formMode)}
            onSelect={setSelectedChapterId}
            onCreate={openCreateForm}
          />
        </aside>

        <section className="min-w-0" aria-label="Selected chapter" aria-busy={refreshing}>
          {formMode && !published ? (
            <ChapterForm
              key={editingChapter?.id || 'new-chapter'}
              storyId={story.id}
              chapter={editingChapter}
              hasChoices={editingChapterHasChoices}
              onSaved={handleChapterSaved}
              onCancel={closeForm}
            />
          ) : (
            <ChapterContent
              chapter={selectedChapter}
              chapters={chapters}
              choices={choices}
              published={published}
              disabled={busy}
              onCreate={openCreateForm}
              onEdit={openEditForm}
              onDelete={requestDelete}
            />
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(chapterToDelete)}
        title="Delete this chapter?"
        description={
          chapterToDelete
            ? `"${chapterToDelete.title}" will be permanently deleted. This will also remove ${incomingChoiceCount} incoming and ${outgoingChoiceCount} outgoing choices. ${
                chapterToDelete.id === story.startChapterId
                  ? 'Your story will no longer have a starting chapter. '
                  : ''
              }This action cannot be undone.${deleteError ? ` ${deleteError}` : ''}`
            : undefined
        }
        confirmLabel="Delete chapter"
        cancelLabel="Keep chapter"
        variant="danger"
        pending={deleting}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </>
  );
}

function StoryEditorContent({ storyId }) {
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
        title="Story not found"
        description="This story does not exist or you do not have access to it."
        action={<ButtonLink to="/my-stories">Return to my stories</ButtonLink>}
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
    return <LoadingState message="Loading your story editor..." />;
  }

  if (editorQuery.error) {
    return (
      <ErrorState
        title="Story editor could not be loaded"
        message={editorQuery.error.message}
        onRetry={editorQuery.retry}
      />
    );
  }

  return <EmptyState title="Story unavailable" description="No story information was returned." />;
}

export function StoryEditorPage() {
  const { storyId } = useParams();

  return (
    <div className="page-width py-10 sm:py-16">
      <div className="mb-6">
        <ButtonLink to="/my-stories" variant="secondary">
          {'\u2190'} Back to my stories
        </ButtonLink>
      </div>

      <StoryEditorContent key={storyId} storyId={storyId} />
    </div>
  );
}
