import { focusFirstError } from '../../components/focus-first-error.js';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { communityApi } from '../../api/community.js';
import { useI18n } from '../../i18n/i18n-context.js';
import { useAuth } from '../auth/auth-context.js';
import { useUnsavedChanges } from '../../hooks/use-unsaved-changes.js';
import { ConfirmDialog } from '../../components/confirm-dialog.jsx';
import { CheckboxField, TextAreaField, TextField } from '../../components/forms.jsx';
import { Alert, Button, Card } from '../../components/ui.jsx';
import {
  communityPath,
  createPartAttempt,
  definitiveRejection,
  draftChanged,
  draftErrors,
  MAX_DEPTH,
  normalizedDraft,
  partDraft,
} from './community-state.js';

export function ContributionForm({
  storyId,
  mode,
  part,
  parentPart,
  writerId,
  contextAvailable,
  refreshing,
  permission,
  onRefresh,
  onClose,
  onSaved,
}) {
  const { t, tc } = useI18n();
  const auth = useAuth();
  const navigate = useNavigate();
  const editing = mode === 'edit';
  const depth = editing ? part.depth : (parentPart?.depth ?? 0) + 1;
  const [original] = useState(() => partDraft(editing ? part : null, depth));
  const [values, setValues] = useState(original);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  const [attempt, setAttempt] = useState(null);
  const [conflict, setConflict] = useState('');
  const [preview, setPreview] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [copyMessage, setCopyMessage] = useState('');
  const [exit, setExit] = useState(null);
  const busy = useRef(false);
  const errorRef = useRef(null);
  const identity = auth.user || auth.lastUser;
  const concealed = !identity || identity.id !== writerId;
  const signedIn = auth.status === 'authenticated' && auth.user.id === writerId;
  const blocked = !contextAvailable || Boolean(conflict) || (!refreshing && !permission);
  const frozen = !editing && Boolean(attempt && error);
  const dirty = !exit && (draftChanged(values, original) || Boolean(attempt));
  // Paging alternatives changes only the search string; it must keep this draft mounted.
  const navigation = useUnsavedChanges(dirty, pending, { ignoreSearch: true });

  useEffect(() => {
    if (exit) navigate(exit, { state: { communityNotice: 'Your continuation was published.' } });
  }, [exit, navigate]);

  function change(field) {
    return (event) =>
      setValues((previous) => ({
        ...previous,
        [field]: field === 'isEnding' ? event.target.checked : event.target.value,
      }));
  }

  function cancel() {
    if (busy.current) return;
    if (dirty) setCancelOpen(true);
    else onClose();
  }

  async function submit(event) {
    event.preventDefault();
    if (busy.current || !signedIn || blocked || refreshing) return;
    const nextErrors = draftErrors(values);
    setErrors(nextErrors);
    focusFirstError(event.currentTarget);
    if (Object.keys(nextErrors).length) {
      event.currentTarget.elements.namedItem(Object.keys(nextErrors)[0])?.focus();
      return;
    }
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      if (editing) {
        await communityApi.updatePart(part.id, normalizedDraft(values));
        onSaved('Your changes were saved.');
      } else {
        const request = createPartAttempt(values, parentPart?.id ?? null, attempt);
        setAttempt(request);
        const created = await communityApi.createPart(storyId, request);
        setExit(communityPath(storyId, created.id));
      }
    } catch (failure) {
      setError(failure);
      const fields = {};
      for (const detail of failure.details || []) {
        if (['title', 'body', 'isEnding'].includes(detail.field))
          fields[detail.field] = detail.message;
      }
      setErrors(fields);
      if (definitiveRejection(failure)) setAttempt(null);
      if (
        failure.status === 404 ||
        failure.code === 'PART_LOCKED' ||
        ['ENDING_HAS_NO_CONTINUATIONS', 'MAX_DEPTH_REACHED'].includes(failure.code)
      ) {
        setConflict(
          failure.code === 'PART_LOCKED'
            ? 'Another continuation was added, so this part can no longer be edited.'
            : 'This writing position is no longer available.',
        );
        onRefresh();
      }
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(`${values.title}\n\n${values.body}`);
      setCopyMessage('Draft copied.');
    } catch {
      setCopyMessage('Select the text in the fields below and copy it manually.');
    }
  }

  return (
    <Card className="mt-8" aria-labelledby="contribution-form-title">
      <h2 id="contribution-form-title" className="font-serif text-3xl">
        {editing ? t('Edit your continuation') : t('Write a new continuation')}
      </h2>
      {concealed ? (
        <div className="mt-5 space-y-4">
          <Alert variant="warning">
            {t(
              'This draft belongs to the account that started it. Sign in with that account to continue, or discard the draft.',
            )}
          </Alert>
          <Button variant="danger" onClick={cancel}>
            {t('Discard draft')}
          </Button>
        </div>
      ) : (
        <>
          <p className="mt-3 leading-relaxed text-muted">
            {editing
              ? t('Your text can change only before anyone continues it.')
              : t(
                  'Part {depth} of {max}. Your continuation is published as soon as you submit it.',
                  { depth, max: MAX_DEPTH },
                )}
          </p>
          <p className="mt-2 text-sm text-muted">
            {editing
              ? t('Editing: {title}', { title: tc(part.title) })
              : parentPart
                ? t('Continuing part {depth}: {title}', {
                    depth: parentPart.depth,
                    title:
                      parentPart.status === 'published' && contextAvailable
                        ? tc(parentPart.title)
                        : t('Unavailable continuation'),
                  })
                : t('Continuing the shared opening.')}
          </p>
          <p className="mt-2 text-sm text-muted">
            {MAX_DEPTH - depth === 1
              ? t('1 further part can follow this position.')
              : t('{count} further parts can follow this position.', {
                  count: Math.max(0, MAX_DEPTH - depth),
                })}
          </p>
          {(blocked || conflict) && (
            <div className="mt-5">
              <Alert variant="warning" title={t('Your draft is still here')}>
                {t(conflict || 'This writing position is unavailable.')}{' '}
                {t('Your text is kept below for copying. You can discard it when you are ready.')}
              </Alert>
            </div>
          )}
          {frozen && !blocked && (
            <div className="mt-5">
              <Alert variant="info">
                {error?.status === 401 || error?.status === 403
                  ? t('Sign in again if prompted, then explicitly retry this draft.')
                  : t(
                      'The result of your previous request could not be confirmed. Retry this same draft to safely check whether it was published.',
                    )}{' '}
                {t('The text is held unchanged until the request is resolved.')}
              </Alert>
            </div>
          )}
          {error && (
            <div ref={errorRef} tabIndex={-1} className="mt-5 outline-none">
              <Alert
                variant="error"
                title={
                  editing ? t('Changes were not confirmed') : t('Publication was not confirmed')
                }
              >
                {error.message}
              </Alert>
            </div>
          )}
          <form onSubmit={submit} noValidate aria-busy={pending} className="mt-6 space-y-5">
            <TextField
              label="Continuation title"
              name="title"
              value={values.title}
              onChange={change('title')}
              error={errors.title}
              hint={t('{count} / 120 characters', { count: [...values.title.trim()].length })}
              required
              autoFocus
              disabled={pending}
              readOnly={blocked || frozen}
            />
            <TextAreaField
              label="Your continuation"
              name="body"
              value={values.body}
              onChange={change('body')}
              rows={12}
              error={errors.body}
              hint={t('{count} / 3000 characters. Write at least 80.', {
                count: [...values.body.trim()].length,
              })}
              required
              disabled={pending}
              readOnly={blocked || frozen}
              className="font-serif leading-8 read-only:bg-paper"
            />
            <CheckboxField
              label="This is an ending"
              description={
                depth === MAX_DEPTH
                  ? 'The final level must end the path.'
                  : 'Readers can explore other branches, but nobody can continue an ending.'
              }
              checked={values.isEnding}
              onChange={change('isEnding')}
              disabled={pending || blocked || frozen || depth === MAX_DEPTH}
            />
            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() => setPreview((previous) => !previous)}
                aria-expanded={preview}
                aria-controls="continuation-preview"
              >
                {preview ? t('Hide preview') : t('Preview text')}
              </Button>
              <Button variant="secondary" disabled={pending} onClick={copyDraft}>
                {t('Copy draft')}
              </Button>
            </div>
            {copyMessage && (
              <p role="status" className="text-sm text-muted">
                {t(copyMessage)}
              </p>
            )}
            {preview && (
              <section
                id="continuation-preview"
                aria-label={t('Plain-text preview')}
                className="rounded-xl border border-line bg-paper p-5"
              >
                <h3 className="font-serif text-2xl">
                  {values.title || t('Untitled continuation')}
                </h3>
                <p className="mt-4 whitespace-pre-wrap break-words font-serif text-lg leading-8 [overflow-wrap:anywhere]">
                  {values.body || t('Your text will appear here.')}
                </p>
                {values.isEnding && (
                  <p className="mt-4 font-semibold text-plum">{t('An ending')}</p>
                )}
              </section>
            )}
            <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
              <Button variant="secondary" disabled={pending} onClick={cancel}>
                {dirty ? t('Discard draft') : t('Cancel writing')}
              </Button>
              {!blocked && (
                <Button type="submit" disabled={pending || refreshing || !signedIn}>
                  {pending
                    ? t('Saving...')
                    : frozen
                      ? t('Retry publishing this draft')
                      : editing
                        ? t('Save my changes')
                        : t('Publish continuation')}
                </Button>
              )}
            </div>
          </form>
        </>
      )}
      <ConfirmDialog
        open={cancelOpen}
        title={t('Discard this draft?')}
        description={t(
          'Your unsaved text and pending retry will be discarded. Copy the draft first if you want to keep it.',
        )}
        confirmLabel={t('Discard draft')}
        cancelLabel={t('Keep writing')}
        pending={pending}
        onConfirm={onClose}
        onCancel={() => setCancelOpen(false)}
      />
      <ConfirmDialog
        open={navigation.blocked}
        title={t('Leave this writing position?')}
        description={t(
          'Changing stories or parents discards this unsaved draft. Copy it first, or stay here to keep writing.',
        )}
        confirmLabel={t('Discard and leave')}
        cancelLabel={t('Keep writing')}
        pending={pending}
        onConfirm={() => navigation.proceed?.()}
        onCancel={() => navigation.reset?.()}
      />
    </Card>
  );
}
