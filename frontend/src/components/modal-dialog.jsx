import { useEffect, useRef } from 'react';

// A native modal dialog: the browser keeps the keyboard focus inside, closes it on Escape and
// gives the focus back to the button that opened it. A press beside the content closes it too.
export function ModalDialog({ open, onClose, label, className, children }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) {
      dialog.showModal();
      // The focused button may stand below a long text, but reading begins at the top.
      dialog.scrollTop = 0;
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={className}
      aria-label={label}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {open && children}
    </dialog>
  );
}
