import { useEffect, useId, useRef, useState } from 'react';

import { TextAreaField } from '../../components/forms.jsx';
import { Alert, Button } from '../../components/ui.jsx';
import { useI18n } from '../../i18n/i18n-context.js';

const CONSEQUENCES = {
  story:
    'Readers will no longer find or read this story. Its author keeps it, and you can unhide it later.',
  'community-story':
    'Readers will no longer see this opening or its continuations. You can unhide it later.',
  'community-part':
    'Readers will see a placeholder instead of this continuation. Continuations after it stay readable, and you can unhide it later.',
};

// Same native <dialog> approach as the shared ConfirmDialog (focus trap, Escape, focus
// return), with a required reason. The <dialog> element stays mounted between items:
// the browser can only return focus to the Hide button if the dialog closes in place.
export function HideReasonDialog({ item, pending = false, error = '', onConfirm, onCancel }) {
  const { t, tc } = useI18n();
  const dialogRef = useRef(null);
  const reasonRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [itemId, setItemId] = useState(item?.id ?? null);

  // Start with an empty reason whenever a different item is being hidden.
  if ((item?.id ?? null) !== itemId) {
    setItemId(item?.id ?? null);
    setReason('');
    setReasonError('');
  }

  const open = Boolean(item);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      reasonRef.current?.focus();
    }

    if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleCancel(event) {
    event.preventDefault();

    if (!pending) onCancel();
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (pending) return;

    // Count characters the same way as the backend (code points after trimming).
    const length = [...reason.trim()].length;

    if (length < 5) {
      setReasonError('Enter a reason of at least 5 characters.');
      reasonRef.current?.focus();
      return;
    }

    if (length > 500) {
      setReasonError('Keep the reason to 500 characters or fewer.');
      reasonRef.current?.focus();
      return;
    }

    onConfirm(reason.trim());
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-busy={pending}
      onCancel={handleCancel}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-line bg-surface p-6 text-ink shadow-xl backdrop:bg-black/50"
    >
      <form onSubmit={handleSubmit} noValidate>
        <h2 id={titleId} className="break-words font-serif text-2xl font-semibold">
          {t('Hide "{title}"?', { title: tc(item?.title) ?? '' })}
        </h2>

        <p id={descriptionId} className="mt-3 leading-relaxed text-muted">
          {item ? t(CONSEQUENCES[item.resourceType]) : ''}
        </p>

        <div className="mt-5">
          <TextAreaField
            ref={reasonRef}
            label={t('Reason')}
            name="reason"
            placeholder={t('Contains offensive language')}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setReasonError('');
            }}
            rows={3}
            maxLength={500}
            hint={t('5 to 500 characters. Only administrators see the reason.')}
            error={t(reasonError)}
            required
            disabled={pending}
          />
        </div>

        {error && (
          <div className="mt-4">
            <Alert variant="error">{t(error)}</Alert>
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" disabled={pending} onClick={onCancel}>
            {t('Cancel')}
          </Button>

          <Button type="submit" variant="danger" disabled={pending}>
            {pending ? t('Hiding...') : t('Hide')}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
