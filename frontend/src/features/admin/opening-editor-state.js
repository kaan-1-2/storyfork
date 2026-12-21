// Pure form-state helpers for the official opening editor. They contain no React, so the
// unit tests can check the save rules directly.

export const FIELDS = ['title', 'description', 'genre', 'coverKey', 'openingBody'];

export function toForm(opening) {
  return {
    title: opening?.title ?? '',
    description: opening?.description ?? '',
    genre: opening?.genre ?? '',
    coverKey: opening?.coverKey ?? '',
    openingBody: opening?.openingBody ?? '',
  };
}

// PATCH sends only what changed, and never the opening text once it is locked.
export function changedFields(values, saved, bodyLocked) {
  const payload = {};

  for (const field of ['title', 'description', 'openingBody']) {
    if (field === 'openingBody' && bodyLocked) continue;

    if (values[field].trim() !== saved[field].trim()) payload[field] = values[field].trim();
  }

  if (values.genre !== saved.genre) payload.genre = values.genre;

  if ((values.coverKey || null) !== (saved.coverKey || null)) {
    payload.coverKey = values.coverKey || null;
  }

  return payload;
}

// When the server refuses a new opening text (409 OPENING_LOCKED), the box shows the saved
// text again and the admin's version moves to a separate copy. Later saves replace the form
// values with the server copy, so keeping the refused text apart stops them from erasing it.
export function keepRejectedText({ values, saved, rejectedBody }) {
  if (values.openingBody === saved.openingBody) return { values, rejectedBody };

  return {
    values: { ...values, openingBody: saved.openingBody },
    rejectedBody: values.openingBody,
  };
}

// A refused opening text counts as unsaved work until the admin discards it.
export function hasUnsavedWork(values, saved, rejectedBody) {
  return rejectedBody !== null || FIELDS.some((field) => values[field] !== saved[field]);
}
