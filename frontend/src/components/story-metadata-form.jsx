import { useRef, useState } from 'react';

import { storiesApi } from '../api/stories.js';
import { useUnsavedChanges } from '../hooks/use-unsaved-changes.js';
import { TextField, TextAreaField, SelectField } from './forms.jsx';
import { Alert, Button, Card } from './ui.jsx';
import { ConfirmDialog } from './confirm-dialog.jsx';
import { useI18n } from '../i18n/i18n-context.js';

export function StoryMetadataForm({ story, genres = [], covers = [], onSaved, onCancel }) {
  const { t } = useI18n();
  const editing = Boolean(story);

  const [title, setTitle] = useState(story?.title ?? '');
  const [description, setDescription] = useState(story?.description ?? '');
  const [genre, setGenre] = useState(story?.genre ?? '');
  const [coverKey, setCoverKey] = useState(story?.coverKey ?? '');

  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const [pending, setPending] = useState(false);

  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  const savingLock = useRef(false);

  const isDirty =
    title !== (story?.title ?? '') ||
    description !== (story?.description ?? '') ||
    genre !== (story?.genre ?? '') ||
    coverKey !== (story?.coverKey ?? '');

  const navigation = useUnsavedChanges(isDirty, pending);

  function validate() {
    const nextErrors = {};

    const titleLength = [...title.trim()].length;
    const descriptionLength = [...description.trim()].length;

    if (titleLength < 3 || titleLength > 120) {
      nextErrors.title = 'Title must contain 3 to 120 characters.';
    }

    if (descriptionLength < 20 || descriptionLength > 1000) {
      nextErrors.description = 'Description must contain 20 to 1000 characters.';
    }

    if (!genres.some((item) => item.key === genre)) {
      nextErrors.genre = 'Please select a valid genre.';
    }

    if (coverKey && !covers.some((item) => item.key === coverKey)) {
      nextErrors.coverKey = 'Please select a valid cover.';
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
    if (pending || savingLock.current) {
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
    setRequestError('');

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      genre,
      coverKey: coverKey || null,
    };

    savingLock.current = true;
    setPending(true);

    let savedStory;

    try {
      savedStory = editing
        ? await storiesApi.updateStory(story.id, payload)
        : await storiesApi.createStory(payload);
    } catch (error) {
      setRequestError(error.message || 'Your story could not be saved.');
      return;
    } finally {
      savingLock.current = false;
      setPending(false);
    }

    if (navigation.blocked) {
      navigation.reset?.();
    }

    onSaved(savedStory);
  }

  const genreOptions = genres.map((item) => ({
    value: item.key,
    label: t(item.label),
  }));

  return (
    <Card>
      <h2 className="font-serif text-3xl text-ink">
        {editing ? t('Edit story details') : t('Create a new story')}
      </h2>

      <p className="mt-2 leading-relaxed text-muted">
        {editing
          ? t('Update the information readers see about your story.')
          : t('Every great adventure starts with an idea.')}
      </p>

      {isDirty && (
        <div className="mt-4">
          <Alert variant="warning">{t('You have unsaved changes.')}</Alert>
        </div>
      )}

      {editing && story.status === 'published' && (
        <div className="mt-5">
          <Alert variant="info">
            {t('You can update story details without changing published chapters or choices.')}
          </Alert>
        </div>
      )}

      {requestError && (
        <div className="mt-5">
          <Alert variant="error" title={t('Story could not be saved')}>
            {t(requestError)}
          </Alert>
        </div>
      )}

      <form className="mt-6 space-y-6" onSubmit={handleSubmit} noValidate aria-busy={pending}>
        <TextField
          label="Story title"
          name="title"
          placeholder={t('Enter your story title...')}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          hint="3 to 120 characters."
          error={errors.title}
          required
          disabled={pending}
        />

        <TextAreaField
          label="Description"
          name="description"
          placeholder={t('What is your story about?')}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={5}
          maxLength={1000}
          hint="20 to 1000 characters."
          error={errors.description}
          required
          disabled={pending}
        />

        <SelectField
          label="Genre"
          name="genre"
          placeholder={t('Select a genre')}
          options={genreOptions}
          value={genre}
          onChange={(event) => setGenre(event.target.value)}
          error={errors.genre}
          required
          disabled={pending}
        />

        <fieldset disabled={pending}>
          <legend className="font-semibold text-ink">{t('Choose a cover')}</legend>

          <p className="mt-2 text-sm text-muted">
            {t('Optional. Select a cover from the StoryFork catalogue.')}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              {
                key: '',
                label: 'Default cover',
                url: null,
              },
              ...covers,
            ].map((cover) => (
              <label
                key={cover.key}
                className={`relative cursor-pointer rounded-xl border-2 p-2 transition focus-within:ring-2 focus-within:ring-plum ${
                  coverKey === cover.key ? 'border-plum bg-lilac' : 'border-line bg-surface'
                }`}
              >
                <input
                  type="radio"
                  name="coverKey"
                  value={cover.key}
                  checked={coverKey === cover.key}
                  onChange={() => setCoverKey(cover.key)}
                  className="absolute right-4 top-4 h-5 w-5 accent-plum"
                />

                {cover.url ? (
                  <img
                    src={cover.url}
                    alt=""
                    className="aspect-[4/5] w-full rounded-lg object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex aspect-[4/5] items-center justify-center rounded-lg bg-lilac font-serif text-6xl text-plum"
                  >
                    Y
                  </div>
                )}

                <span className="mt-2 block text-center text-sm font-medium text-ink">
                  {t(cover.label)}
                </span>
              </label>
            ))}
          </div>

          {errors.coverKey && (
            <p role="alert" className="mt-2 text-sm text-danger">
              {t(errors.coverKey)}
            </p>
          )}
        </fieldset>

        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-6">
          <Button variant="secondary" onClick={handleCancel} disabled={pending}>
            {t('Cancel')}
          </Button>

          <Button type="submit" disabled={pending}>
            {pending ? t('Saving...') : editing ? t('Save changes') : t('Create story')}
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
