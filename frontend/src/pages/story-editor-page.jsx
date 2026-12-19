import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';

import { storiesApi } from '../api/stories.js';
import { useApiQuery } from '../hooks/use-api-query.js';

import {
  Alert,
  ButtonLink,
  Card,
  PageHeader,
  StatusBadge,
  LoadingState,
  EmptyState,
  ErrorState,
} from '../components/ui.jsx';

function EditorStat({ label, value }) {
  return (
    <Card>
      <p className="text-sm font-medium text-muted">{label}</p>

      <p className="mt-2 font-serif text-3xl text-plum">{value}</p>
    </Card>
  );
}

function ChapterList({ chapters, selectedChapterId, startChapterId, onSelect }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-serif text-2xl text-ink">Chapters</h2>

        <span className="rounded-full bg-lilac px-3 py-1 text-sm font-medium text-plum">
          {chapters.length} / 30
        </span>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-muted">
        Explore the chapters that make up your story.
      </p>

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
                onClick={() => onSelect(chapter.id)}
                className={`min-h-16 w-full rounded-xl border p-4 text-left transition ${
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

function ChapterContent({ chapter, chapters, choices, published }) {
  if (!chapter) {
    return (
      <EmptyState
        title="Your story begins here"
        description={
          published
            ? 'There are no available chapters to display.'
            : 'Create your first chapter to begin building your branching adventure.'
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
        <p className="text-sm font-semibold text-plum">Chapter content</p>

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

function EditorWorkspace({ graph }) {
  const { story, chapters, choices } = graph;

  const [selectedChapterId, setSelectedChapterId] = useState(null);

  const published = story.status === 'published';

  const selectedChapter =
    chapters.find((chapter) => chapter.id === selectedChapterId) ||
    chapters.find((chapter) => chapter.id === story.startChapterId) ||
    chapters[0] ||
    null;

  const endingCount = chapters.filter((chapter) => chapter.isEnding).length;

  const startChapter = chapters.find((chapter) => chapter.id === story.startChapterId);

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
            onSelect={setSelectedChapterId}
          />
        </aside>

        <section className="min-w-0" aria-label="Selected chapter">
          <ChapterContent
            chapter={selectedChapter}
            chapters={chapters}
            choices={choices}
            published={published}
          />
        </section>
      </div>
    </>
  );
}

export function StoryEditorPage() {
  const { storyId } = useParams();

  const loadEditor = useCallback((signal) => storiesApi.getEditor(storyId, { signal }), [storyId]);

  const editorQuery = useApiQuery(loadEditor);

  return (
    <div className="page-width py-10 sm:py-16">
      <div className="mb-6">
        <ButtonLink to="/my-stories" variant="secondary">
          {'\u2190'} Back to my stories
        </ButtonLink>
      </div>

      {editorQuery.loading ? (
        <LoadingState message="Loading your story editor..." />
      ) : editorQuery.error?.status === 404 ? (
        <EmptyState
          title="Story not found"
          description="This story does not exist or you do not have access to it."
          action={<ButtonLink to="/my-stories">Return to my stories</ButtonLink>}
        />
      ) : editorQuery.error ? (
        <ErrorState
          title="Story editor could not be loaded"
          message={editorQuery.error.message}
          onRetry={editorQuery.retry}
        />
      ) : editorQuery.data ? (
        <EditorWorkspace key={storyId} graph={editorQuery.data} />
      ) : (
        <EmptyState title="Story unavailable" description="No story information was returned." />
      )}
    </div>
  );
}
