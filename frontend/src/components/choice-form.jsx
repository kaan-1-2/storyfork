import { focusFirstError } from './focus-first-error.js';
import { useRef, useState } from 'react';

import { storiesApi } from '../api/stories.js';
import { useUnsavedChanges } from '../hooks/use-unsaved-changes.js';
import { TextField, SelectField } from './forms.jsx';
import { Alert, Button, Card } from './ui.jsx';
import { ConfirmDialog } from './confirm-dialog.jsx';
import { useI18n } from '../i18n/i18n-context.js';

export function ChoiceForm({ chapter, choice, chapters, choices, onSaved, onCancel }) {
  const { t } = useI18n();
  const editing = Boolean(choice);

  const chapterChoices = choices.filter((item) => item.chapterId === chapter.id);

  const availableTargets = chapters.filter(
    (item) =>
      item.id !== chapter.id &&
      !chapterChoices.some(
        (existing) => existing.id !== choice?.id && existing.targetChapterId === item.id,
      ),
  );

  const maxPosition = editing ? chapterChoices.length : chapterChoices.length + 1;

  const [label, setLabel] = useState(choice?.label ?? '');

  const [targetChapterId, setTargetChapterId] = useState(choice?.targetChapterId ?? '');

  const [position, setPosition] = useState(String(choice?.position ?? maxPosition));

  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const [pending, setPending] = useState(false);

  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  const savingLock = useRef(false);

  const isDirty =
    label !== (choice?.label ?? '') ||
    targetChapterId !== (choice?.targetChapterId ?? '') ||
    position !== String(choice?.position ?? maxPosition);

  const navigation = useUnsavedChanges(isDirty, pending);

  function validate() {
    const nextErrors = {};
    const length = [...label.trim()].length;
    const numericPosition = Number(position);

    if (length < 1 || length > 120) {
      nextErrors.label = 'Choice label must contain 1 to 120 characters.';
    }

    if (!availableTargets.some((item) => item.id === targetChapterId)) {
      nextErrors.targetChapterId = 'Please select an available target chapter.';
    }

    if (
      !Number.isInteger(numericPosition) ||
      numericPosition < 1 ||
      numericPosition > maxPosition
    ) {
      nextErrors.position = 'Please select a valid position.';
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
    focusFirstError(event.currentTarget);
    setRequestError('');

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    if (chapter.isEnding || (!editing && chapterChoices.length >= 3)) {
      setRequestError('This chapter cannot accept another choice.');
      return;
    }

    const payload = {
      label: label.trim(),
      targetChapterId,
      position: Number(position),
    };

    savingLock.current = true;
    setPending(true);

    let savedChoice;

    try {
      savedChoice = editing
        ? await storiesApi.updateChoice(choice.id, payload)
        : await storiesApi.createChoice(chapter.id, payload);
    } catch (error) {
      setRequestError(error.message || 'The choice could not be saved.');
      return;
    } finally {
      savingLock.current = false;
      setPending(false);
    }

    if (navigation.blocked) {
      navigation.reset?.();
    }

    onSaved(savedChoice);
  }

  const targetOptions = availableTargets.map((item) => ({
    value: item.id,
    label: item.isEnding ? `${item.title} (${t('Ending')})` : item.title,
  }));

  const positionOptions = Array.from({ length: maxPosition }, (_, index) => ({
    value: String(index + 1),
    label: String(index + 1),
  }));

  return (
    <Card>
      <h2 className="font-serif text-3xl text-ink">
        {editing ? t('Edit choice') : t('Add a choice')}
      </h2>

      <p className="mt-2 text-sm text-muted">
        {t('Source chapter: {title}', { title: chapter.title })}
      </p>

      {isDirty && (
        <div className="mt-4">
          <Alert variant="warning">{t('You have unsaved changes.')}</Alert>
        </div>
      )}

      {requestError && (
        <div className="mt-5">
          <Alert variant="error" title={t('Choice could not be saved')}>
            {t(requestError)}
          </Alert>
        </div>
      )}

      {availableTargets.length === 0 && (
        <div className="mt-5">
          <Alert variant="warning">
            {t('No available target chapters. Create another chapter before adding a choice.')}
          </Alert>
        </div>
      )}

      <form className="mt-6 space-y-6" onSubmit={handleSubmit} noValidate aria-busy={pending}>
        <TextField
          label="Choice label"
          name="label"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder={t('What can the reader choose?')}
          maxLength={120}
          hint="1 to 120 characters."
          error={errors.label}
          required
          disabled={pending}
        />

        <SelectField
          label="Target chapter"
          name="targetChapterId"
          placeholder={t('Select a target chapter')}
          options={targetOptions}
          value={targetChapterId}
          onChange={(event) => setTargetChapterId(event.target.value)}
          error={errors.targetChapterId}
          required
          disabled={pending}
        />

        <SelectField
          label="Position"
          name="position"
          options={positionOptions}
          value={position}
          onChange={(event) => setPosition(event.target.value)}
          hint="Controls the order in which readers see choices."
          error={errors.position}
          required
          disabled={pending}
        />

        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-6">
          <Button variant="secondary" onClick={handleCancel} disabled={pending}>
            {t('Cancel')}
          </Button>

          <Button type="submit" disabled={pending || availableTargets.length === 0}>
            {pending ? t('Saving...') : editing ? t('Save choice') : t('Create choice')}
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
