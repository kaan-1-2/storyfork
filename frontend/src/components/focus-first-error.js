// Takes the reader to the first field with a mistake, which may be far above the button.
export function focusFirstError(form) {
  requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus());
}
