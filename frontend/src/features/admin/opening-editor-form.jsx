import { focusFirstError } from '../../components/focus-first-error.js';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { adminApi } from '../../api/admin.js';
import { useUnsavedChanges } from '../../hooks/use-unsaved-changes.js';
import { ConfirmDialog } from '../../components/confirm-dialog.jsx';
import { SelectField, TextAreaField, TextField } from '../../components/forms.jsx';
import { Alert, Button, ButtonLink, Card, PageHeader, StatusBadge } from '../../components/ui.jsx';
import { changedFields, hasUnsavedWork, keepRejectedText, toForm } from './opening-editor-state.js';
import { useI18n } from '../../i18n/i18n-context.js';

// Counts characters the same way as the backend (Unicode code points after trimming).
function length(value) {
  return [...value.trim()].length;
}

export function OpeningEditorForm({ opening, genres = [], covers = [] }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const creating = !opening;

  const [current, setCurrent] = useState(opening);
  const [saved, setSaved] = useState(() => toForm(opening));
  const [values, setValues] = useState(() => toForm(opening));

  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const [successMessage, setSuccessMessage] = useState(() =>
    typeof location.state?.notice === 'string' ? location.state.notice : '',
  );
  const [pending, setPending] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [dialogError, setDialogError] = useState('');
  const [lockedByServer, setLockedByServer] = useState(false);
  // The opening text the server refused after a member contributed; kept until discarded.
  const [rejectedBody, setRejectedBody] = useState(null);
  const [copyState, setCopyState] = useState('');
  const [exit, setExit] = useState(null);

  const busy = useRef(false);

  const draft = creating || current.status === 'draft';
  const bodyLocked = Boolean(current?.hasContributions) || lockedByServer;
  const isDirty = !exit && hasUnsavedWork(values, saved, rejectedBody);

  const navigation = useUnsavedChanges(isDirty, pending);

  // Leave only after the saved state has rendered, so the unsaved-changes guard lets us go.
  useEffect(() => {
    if (exit) navigate(exit.to, exit.options);
  }, [exit, navigate]);

  function setField(field) {
    return (event) => {
      const { value } = event.target;

      setValues((previous) => ({ ...previous, [field]: value }));
    };
  }

  function validate() {
    const nextErrors = {};
    const titleLength = length(values.title);
    const descriptionLength = length(values.description);
    const bodyLength = length(values.openingBody);

    if (titleLength < 3 || titleLength > 120) {
      nextErrors.title = 'Title must contain 3 to 120 characters.';
    }

    if (descriptionLength < 20 || descriptionLength > 1000) {
      nextErrors.description = 'Description must contain 20 to 1000 characters.';
    }

    if (!genres.some((item) => item.key === values.genre)) {
      nextErrors.genre = 'Select a genre.';
    }

    if (values.coverKey && !covers.some((item) => item.key === values.coverKey)) {
      nextErrors.coverKey = 'Select a cover from the catalogue.';
    }

    if (!bodyLocked && (bodyLength < 80 || bodyLength > 5000)) {
      nextErrors.openingBody = 'Opening text must contain 80 to 5000 characters.';
    }

    return nextErrors;
  }

  function acceptServerCopy(updated) {
    const form = toForm(updated);

    setCurrent(updated);
    setSaved(form);
    setValues(form);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy.current) return;

    const nextErrors = validate();

    setErrors(nextErrors);
    focusFirstError(event.currentTarget);
    setRequestError('');
    setSuccessMessage('');

    if (Object.keys(nextErrors).length > 0) return;

    busy.current = true;
    setPending(true);

    try {
      if (creating) {
        const created = await adminApi.createOpening({
          title: values.title.trim(),
          description: values.description.trim(),
          genre: values.genre,
          coverKey: values.coverKey || null,
          openingBody: values.openingBody.trim(),
        });

        setExit({
          to: `/admin/openings/${encodeURIComponent(created.id)}`,
          options: {
            replace: true,
            state: { notice: t('"{title}" was saved as a draft.', { title: created.title }) },
          },
        });

        return;
      }

      const payload = changedFields(values, saved, bodyLocked);

      if (Object.keys(payload).length === 0) {
        setValues(saved);
        return;
      }

      acceptServerCopy(await adminApi.updateOpening(current.id, payload));
      setSuccessMessage('Your changes were saved.');
    } catch (error) {
      if (error.code === 'OPENING_LOCKED') {
        const kept = keepRejectedText({ values, saved, rejectedBody });

        setValues(kept.values);
        setRejectedBody(kept.rejectedBody);
        setLockedByServer(true);
      }

      setRequestError(error.message || 'The opening could not be saved. Try again.');
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function copyRejectedText() {
    try {
      await navigator.clipboard.writeText(rejectedBody);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  }

  // The refused text disappears only when the admin explicitly discards it.
  function discardRejectedText() {
    setRejectedBody(null);
    setCopyState('');
  }

  function openDialog(type) {
    setDialogError('');
    setSuccessMessage('');
    setDialog(type);
  }

  function closeDialog() {
    if (busy.current) return;

    setDialog(null);
    setDialogError('');
  }

  async function confirmDialog() {
    if (busy.current || !current) return;

    busy.current = true;
    setPending(true);
    setDialogError('');

    try {
      if (dialog === 'publish') {
        acceptServerCopy(await adminApi.publishOpening(current.id));
        setDialog(null);
        setSuccessMessage(
          t('"{title}" was published. Readers can now find it.', { title: current.title }),
        );
      } else {
        await adminApi.deleteOpening(current.id);
        setExit({
          to: '/admin',
          options: { state: { notice: t('"{title}" was deleted.', { title: current.title }) } },
        });
      }
    } catch (error) {
      setDialogError(error.message || 'The action could not be completed. Try again.');
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  function keepEditing() {
    navigation.reset?.();
  }

  function discardChanges() {
    navigation.proceed?.();
  }

  const genreOptions = genres.map((item) => ({ value: item.key, label: t(item.label) }));

  return (
    <>
      <PageHeader
        eyebrow={t('Official opening')}
        title={creating ? t('New opening') : current.title}
        description={
          creating
            ? t('Write the first part of a community story. It stays private until you publish it.')
            : t('Edit the opening that members continue.')
        }
        actions={
          !creating && (
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={current.status} />

              {current.hiddenAt && <StatusBadge status="hidden" />}
            </div>
          )
        }
      />

      <div className="space-y-4">
        {successMessage && <Alert variant="success">{t(successMessage)}</Alert>}

        {!creating && draft && (
          <Alert variant="info" title={t('Draft')}>
            {t('Only administrators can see this opening until you publish it.')}
          </Alert>
        )}

        {current?.hiddenAt && (
          <Alert variant="warning" title={t('Hidden by moderation')}>
            {current.moderationReason
              ? `${t('Reason: {reason}', { reason: current.moderationReason })}. `
              : ''}
            {t('Readers cannot see this opening until it is unhidden in the Moderation tab.')}
          </Alert>
        )}

        {bodyLocked && (
          <Alert variant="info" title={t('Opening text is locked')}>
            {lockedByServer
              ? t(
                  'A member contributed while you were editing, so the opening text can no longer change. Your unsaved version is kept below the opening text until you discard it.',
                )
              : t(
                  'Members have already continued this opening, so its text can no longer change. You can still edit the title, description, genre, and cover.',
                )}
          </Alert>
        )}

        {isDirty && <Alert variant="warning">{t('You have unsaved changes.')}</Alert>}

        {requestError && (
          <Alert variant="error" title={t('The opening could not be saved')}>
            {t(requestError)}
          </Alert>
        )}
      </div>

      <Card className="mt-6">
        <form className="space-y-6" onSubmit={handleSubmit} noValidate aria-busy={pending}>
          <TextField
            label="Title"
            name="title"
            placeholder={t('The Lighthouse Keeper')}
            value={values.title}
            onChange={setField('title')}
            maxLength={120}
            hint="3 to 120 characters."
            error={errors.title}
            required
            disabled={pending}
          />

          <TextAreaField
            label="Description"
            name="description"
            placeholder={t('A lighthouse keeper hears a knock that should be impossible.')}
            value={values.description}
            onChange={setField('description')}
            rows={3}
            maxLength={1000}
            hint="20 to 1000 characters. Readers see it on the opening card."
            error={errors.description}
            required
            disabled={pending}
          />

          <SelectField
            label="Genre"
            name="genre"
            placeholder={t('Select a genre')}
            options={genreOptions}
            value={values.genre}
            onChange={setField('genre')}
            error={errors.genre}
            required
            disabled={pending}
          />

          <fieldset disabled={pending}>
            <legend className="font-semibold text-ink">{t('Cover')}</legend>

            <p className="mt-2 text-sm text-muted">
              {t('Optional. Choose one from the catalogue.')}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[{ key: '', label: 'Default cover', url: null }, ...covers].map((cover) => (
                <label
                  key={cover.key}
                  className={`relative cursor-pointer rounded-xl border-2 p-2 transition focus-within:ring-2 focus-within:ring-plum ${
                    values.coverKey === cover.key
                      ? 'border-plum bg-lilac'
                      : 'border-line bg-surface'
                  }`}
                >
                  <input
                    type="radio"
                    name="coverKey"
                    value={cover.key}
                    checked={values.coverKey === cover.key}
                    onChange={setField('coverKey')}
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
                      className="flex aspect-[4/5] items-center justify-center rounded-lg bg-lilac"
                    >
                      <img src="/logo.svg" alt="" className="h-16 w-16" />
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

          <TextAreaField
            label="Opening text"
            name="openingBody"
            placeholder={t(
              'The lamp went dark at midnight, and for the first time in forty years...',
            )}
            value={values.openingBody}
            onChange={setField('openingBody')}
            rows={14}
            maxLength={5000}
            hint={
              bodyLocked
                ? 'Locked because members have contributed.'
                : '80 to 5000 characters. Members continue the story from here.'
            }
            error={errors.openingBody}
            required={!bodyLocked}
            readOnly={bodyLocked}
            disabled={pending}
            className="font-serif leading-relaxed read-only:bg-paper"
          />

          {rejectedBody !== null && (
            <section
              aria-labelledby="rejected-text-title"
              className="space-y-3 rounded-xl border border-amber-700 bg-amber-50 p-4"
            >
              <h3 id="rejected-text-title" className="font-semibold text-amber-950">
                {t('Your unsaved opening text')}
              </h3>

              <p className="text-sm leading-relaxed text-amber-950">
                {t(
                  'It could not be saved because the opening is now locked. Copy it if you want to keep it. It stays here until you discard it.',
                )}
              </p>

              <TextAreaField
                label="Your version"
                name="rejectedOpeningBody"
                value={rejectedBody}
                rows={8}
                readOnly
                className="font-serif leading-relaxed read-only:bg-paper"
              />

              <div className="flex flex-wrap gap-3">
                <Button variant="secondary" onClick={copyRejectedText}>
                  {copyState === 'copied' ? t('Copied') : t('Copy text')}
                </Button>

                <Button variant="danger" onClick={discardRejectedText}>
                  {t('Discard my text')}
                </Button>
              </div>

              {copyState === 'failed' && (
                <p role="alert" className="text-sm font-medium text-danger">
                  {t('Copying is not available here. Select the text above and copy it manually.')}
                </p>
              )}
            </section>
          )}

          <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-6">
            <ButtonLink to="/admin" variant="secondary">
              {t('Cancel')}
            </ButtonLink>

            <Button type="submit" disabled={pending}>
              {pending ? t('Saving...') : creating ? t('Save draft') : t('Save changes')}
            </Button>
          </div>
        </form>
      </Card>

      {!creating && (
        <Card className="mt-6">
          <h2 className="font-serif text-2xl text-ink">{t('Publish or delete')}</h2>

          <p className="mt-2 leading-relaxed text-muted">
            {draft
              ? t(
                  'Publishing makes this opening public and lets members continue it. It cannot be undone.',
                )
              : t(
                  'This opening is published. Deleting it removes it and its continuations for everyone.',
                )}
          </p>

          {draft && isDirty && (
            <p className="mt-3 text-sm font-medium text-amber-900">
              {t('Save your changes before publishing.')}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            {draft && (
              <Button
                onClick={() => openDialog('publish')}
                disabled={pending || isDirty}
                className={isDirty && !pending ? 'disabled:cursor-not-allowed' : ''}
              >
                {t('Publish opening')}
              </Button>
            )}

            <Button variant="danger" onClick={() => openDialog('delete')} disabled={pending}>
              {t('Delete opening')}
            </Button>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={dialog === 'publish'}
        title={t('Publish this opening?')}
        description={[
          t(
            '"{title}" will become visible to every reader, and members will be able to continue it. Publishing cannot be undone.',
            { title: current?.title ?? '' },
          ),
          dialogError ? t(dialogError) : '',
        ]
          .filter(Boolean)
          .join(' ')}
        confirmLabel={t('Publish opening')}
        cancelLabel={t('Not yet')}
        variant="primary"
        pending={pending}
        onConfirm={confirmDialog}
        onCancel={closeDialog}
      />

      <ConfirmDialog
        open={dialog === 'delete'}
        title={t('Delete this opening?')}
        description={[
          t(
            '"{title}" will be removed for everyone, and its continuations will no longer be readable. This action cannot be undone.',
            { title: current?.title ?? '' },
          ),
          dialogError ? t(dialogError) : '',
        ]
          .filter(Boolean)
          .join(' ')}
        confirmLabel={t('Delete opening')}
        cancelLabel={t('Keep opening')}
        variant="danger"
        pending={pending}
        onConfirm={confirmDialog}
        onCancel={closeDialog}
      />

      <ConfirmDialog
        open={navigation.blocked}
        title={t('Discard unsaved changes?')}
        description={t('Your unsaved changes will be lost if you leave this page.')}
        confirmLabel={t('Discard changes')}
        cancelLabel={t('Keep editing')}
        variant="danger"
        pending={pending}
        onConfirm={discardChanges}
        onCancel={keepEditing}
      />
    </>
  );
}
