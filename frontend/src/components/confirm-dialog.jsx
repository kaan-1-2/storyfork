import { useEffect, useId, useRef } from 'react';
import { Button } from './ui.jsx';
import { useI18n } from '../i18n/i18n-context.js';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  pending = false,
  onConfirm,
  onCancel,
}) {
  const { t } = useI18n();
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    }

    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleCancel(event) {
    event.preventDefault();

    if (!pending) {
      onCancel();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      aria-busy={pending}
      onCancel={handleCancel}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-surface p-6 text-ink shadow-xl backdrop:bg-black/50"
    >
      <h2 id={titleId} className="font-serif text-2xl font-semibold">
        {title ?? t('Are you sure?')}
      </h2>

      {description && (
        <p id={descriptionId} className="mt-3 leading-relaxed text-muted">
          {description}
        </p>
      )}

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="secondary" disabled={pending} onClick={onCancel} autoFocus>
          {cancelLabel ?? t('Cancel')}
        </Button>

        <Button variant={variant} disabled={pending} onClick={onConfirm}>
          {pending ? t('Please wait...') : (confirmLabel ?? t('Confirm'))}
        </Button>
      </div>
    </dialog>
  );
}
