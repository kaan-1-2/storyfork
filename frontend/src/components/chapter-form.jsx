import { focusFirstError } from './focus-first-error.js';
import { useRef, useState } from 'react';

import { storiesApi } from '../api/stories.js';
import { useUnsavedChanges } from '../hooks/use-unsaved-changes.js';
import { TextField, TextAreaField, CheckboxField } from './forms.jsx';
import { Alert, Button, Card } from './ui.jsx';
import { ConfirmDialog } from './confirm-dialog.jsx';
import { useI18n } from '../i18n/i18n-context.js';

export function ChapterForm({ storyId, chapter, hasChoices = false, onSaved, onCancel }) {
  const { t } = useI18n();
  const editing = Boolean(chapter);

  const [title, setTitle] = useState(chapter?.title ?? '');
  const [body, setBody] = useState(chapter?.body ?? '');
  const [isEnding, setIsEnding] = useState(chapter?.isEnding ?? false);

  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const [pending, setPending] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  const savingLock = useRef(false);

  const isDirty =
    title !== (chapter?.title ?? '') ||
    body !== (chapter?.body ?? '') ||
    isEnding !== (chapter?.isEnding ?? false);

  const navigation = useUnsavedChanges(isDirty, pending);

  function validate() {
    const nextErrors = {};

    const titleLength = [...title.trim()].length;
    const bodyLength = [...body.trim()].length;

    if (titleLength < 1 || titleLength > 120) {
      nextErrors.title = 'Chapter title must contain 1 to 120 characters.';
    }

    if (bodyLength < 80 || bodyLength > 5000) {
      nextErrors.body = 'Chapter content must contain 80 to 5000 characters.';
    }

    if (isEnding && hasChoices) {
      nextErrors.isEnding = 'Remove outgoing choices before making this an ending.';
    }

    return nextErrors;
  }

  function handleCancel() {
    if (pending || savingLock.current) {
      return;
    }

    if (isDirty) {
      setCancelConfirmOpen(true);
      return;
    }

    onCancel();
  }

  function handleKeepEditing() {
    if (pending) {
      return;
    }

    if (navigation.blocked) {
      navigation.reset?.();
    }

    setCancelConfirmOpen(false);
  }

  function handleDiscardChanges() {
    if (pending || savingLock.current) {
      return;
    }

    if (navigation.blocked) {
      navigation.proceed?.();
      return;
    }

    setCancelConfirmOpen(false);
    onCancel();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (savingLock.current) {
      return;
    }

    const validationErrors = validate();

    setErrors(validationErrors);
    focusFirstError(event.currentTarget);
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

    if (navigation.blocked) {
      navigation.reset?.();
    }

    onSaved(savedChapter);
  }

  return (
    <Card>
      <h2 className="font-serif text-3xl text-ink">
        {editing ? t('Edit chapter') : t('Create a chapter')}
      </h2>

      <p className="mt-2 leading-relaxed text-muted">
        {editing
          ? t('Update this part of your branching story.')
          : t('Add a new part to your branching story.')}
      </p>

      {isDirty && (
        <div className="mt-4">
          <Alert variant="warning">{t('You have unsaved changes.')}</Alert>
        </div>
      )}

      {requestError && (
        <div className="mt-5">
          <Alert variant="error" title={t('Chapter could not be saved')}>
            {t(requestError)}
          </Alert>
        </div>
      )}

      <form className="mt-6 space-y-6" onSubmit={handleSubmit} noValidate aria-busy={pending}>
        <TextField
          label="Chapter title"
          name="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t('Enter a chapter title...')}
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
          placeholder={t('Write your chapter here...')}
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
            {t('Remove outgoing choices before converting this chapter into an ending.')}
          </Alert>
        )}

        {errors.isEnding && (
          <p role="alert" className="text-sm text-danger">
            {t(errors.isEnding)}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-6">
          <Button variant="secondary" onClick={handleCancel} disabled={pending}>
            {t('Cancel')}
          </Button>

          <Button type="submit" disabled={pending}>
            {pending ? t('Saving...') : editing ? t('Save chapter') : t('Create chapter')}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={cancelConfirmOpen || navigation.blocked}
        title={pending ? t('Save in progress') : t('Discard unsaved changes?')}
        description={
          pending
            ? t('Please wait until the save operation finishes.')
            : t('Your unsaved changes will be lost if you leave this form.')
        }
        confirmLabel={t('Discard changes')}
        cancelLabel={t('Keep editing')}
        variant="danger"
        pending={pending}
        onConfirm={handleDiscardChanges}
        onCancel={handleKeepEditing}
      />
    </Card>
  );
}
