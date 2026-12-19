import { useRef, useState } from 'react';

import { storiesApi } from '../api/stories.js';
import { TextField, TextAreaField, CheckboxField } from './forms.jsx';
import { Alert, Button, Card } from './ui.jsx';

export function ChapterForm({ storyId, chapter, hasChoices = false, onSaved, onCancel }) {
  const editing = Boolean(chapter);

  const [title, setTitle] = useState(chapter?.title ?? '');
  const [body, setBody] = useState(chapter?.body ?? '');
  const [isEnding, setIsEnding] = useState(chapter?.isEnding ?? false);

  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const [pending, setPending] = useState(false);

  const savingLock = useRef(false);

  function validate() {
    const nextErrors = {};

    if (title.trim().length < 1 || title.trim().length > 120) {
      nextErrors.title = 'Chapter title must contain 1 to 120 characters.';
    }

    if (body.trim().length < 80 || body.trim().length > 5000) {
      nextErrors.body = 'Chapter content must contain 80 to 5000 characters.';
    }

    if (isEnding && hasChoices) {
      nextErrors.isEnding = 'Remove outgoing choices before making this an ending.';
    }

    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (savingLock.current) {
      return;
    }

    const validationErrors = validate();

    setErrors(validationErrors);
    setRequestError('');

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = {
      title: title.trim(),
      body: body.trim(),
      isEnding,
    };

    savingLock.current = true;
    setPending(true);

    let savedChapter;

    try {
      savedChapter = editing
        ? await storiesApi.updateChapter(chapter.id, payload)
        : await storiesApi.createChapter(storyId, payload);
    } catch (error) {
      setRequestError(error.message || 'The chapter could not be saved.');
      return;
    } finally {
      savingLock.current = false;
      setPending(false);
    }

    onSaved(savedChapter);
  }

  return (
    <Card>
      <h2 className="font-serif text-3xl text-ink">
        {editing ? 'Edit chapter' : 'Create a chapter'}
      </h2>

      <p className="mt-2 leading-relaxed text-muted">
        {editing
          ? 'Update this part of your branching story.'
          : 'Add a new part to your branching story.'}
      </p>

      {requestError && (
        <div className="mt-5">
          <Alert variant="error" title="Chapter could not be saved">
            {requestError}
          </Alert>
        </div>
      )}

      <form className="mt-6 space-y-6" onSubmit={handleSubmit} noValidate aria-busy={pending}>
        <TextField
          label="Chapter title"
          name="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Enter a chapter title..."
          maxLength={120}
          hint="1 to 120 characters."
          error={errors.title}
          required
          disabled={pending}
        />

        <TextAreaField
          label="Chapter content"
          name="body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Write your chapter here..."
          rows={10}
          maxLength={5000}
          hint="80 to 5000 characters."
          error={errors.body}
          required
          disabled={pending}
        />

        <CheckboxField
          label="This is an ending chapter"
          description="Ending chapters cannot have outgoing choices."
          checked={isEnding}
          onChange={(event) => setIsEnding(event.target.checked)}
          disabled={pending || hasChoices}
        />

        {hasChoices && (
          <Alert variant="info">
            Remove outgoing choices before converting this chapter into an ending.
          </Alert>
        )}

        {errors.isEnding && (
          <p role="alert" className="text-sm text-danger">
            {errors.isEnding}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-6">
          <Button variant="secondary" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>

          <Button type="submit" disabled={pending}>
            {pending ? 'Saving...' : editing ? 'Save chapter' : 'Create chapter'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
