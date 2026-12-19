import { useEffect, useId, useRef } from 'react';
import { Button } from './ui.jsx';

export function ConfirmDialog({
  open,
  title = 'Are you sure?',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  pending = false,
  onConfirm,
  onCancel,
}) {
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
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-white p-6 text-ink shadow-xl backdrop:bg-black/50"
    >
      <h2 id={titleId} className="font-serif text-2xl font-semibold">
        {title}
      </h2>

      {description && (
        <p id={descriptionId} className="mt-3 leading-relaxed text-muted">
          {description}
        </p>
      )}

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="secondary" disabled={pending} onClick={onCancel} autoFocus>
          {cancelLabel}
        </Button>

        <Button variant={variant} disabled={pending} onClick={onConfirm}>
          {pending ? 'Please wait...' : confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
