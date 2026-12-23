export const MAX_DEPTH = 20;
export const COMMUNITY_GENRES = [
  'fantasy',
  'mystery',
  'science-fiction',
  'adventure',
  'slice-of-life',
];

export function communityPath(storyId, partId = null) {
  const root = `/community/${encodeURIComponent(storyId)}`;
  return partId ? `${root}/parts/${encodeURIComponent(partId)}` : root;
}

export function readCommunityFilters(params) {
  const page = Number(params.get('page'));
  const genre = params.get('genre') || '';
  return {
    q: (params.get('q') || '').trim().slice(0, 120),
    genre: COMMUNITY_GENRES.includes(genre) ? genre : '',
    sort: params.get('sort') === 'title' ? 'title' : 'newest',
    page: Number.isSafeInteger(page) && page >= 1 ? page : 1,
  };
}

export function partDraft(part = null, depth = 1) {
  return {
    title: part?.title ?? '',
    body: part?.body ?? '',
    isEnding: part?.isEnding ?? depth === MAX_DEPTH,
  };
}

export function normalizedDraft(values) {
  return {
    title: values.title.trim(),
    body: values.body.trim(),
    isEnding: Boolean(values.isEnding),
  };
}

export function draftErrors(values) {
  const titleLength = [...values.title.trim()].length;
  const bodyLength = [...values.body.trim()].length;
  const errors = {};
  if (titleLength < 1 || titleLength > 120) errors.title = 'Enter a title of 1 to 120 characters.';
  if (bodyLength < 80 || bodyLength > 3000) errors.body = 'Write 80 to 3000 characters.';
  if (values.title.includes('\u0000'))
    errors.title = 'Remove the invalid character from the title.';
  if (values.body.includes('\u0000')) errors.body = 'Remove the invalid character from the text.';
  return errors;
}

export function draftChanged(values, original) {
  return ['title', 'body', 'isEnding'].some((field) => values[field] !== original[field]);
}

// Retain the entire attempt, not just its key: a lost response must be retried with the
// same parent and normalized payload. Editing can resume after a definitive rejection.
export function createPartAttempt(
  values,
  parentPartId,
  existing = null,
  makeId = () => crypto.randomUUID(),
) {
  return existing || { parentPartId, ...normalizedDraft(values), clientRequestId: makeId() };
}

export function definitiveRejection(error) {
  return [400, 404, 409].includes(error.status);
}

export function continuationBlocked(part) {
  if (!part) return '';
  if (part.status === 'hidden')
    return 'This part is hidden. You can read its existing continuations below.';
  if (part.status === 'deleted')
    return 'This part was removed by its author. Existing continuations remain readable.';
  if (part.depth >= MAX_DEPTH)
    return 'This path has reached its final level. Choose an earlier part to write a different branch.';
  if (part.isEnding)
    return 'This is an ending. Choose an earlier part to explore or write another direction.';
  return '';
}

// Bookmark persistence belongs to SF-09; this descriptor is passed to its action slot.
export function bookmarkPosition(storyId, part = null) {
  return {
    communityStoryId: storyId,
    partId: part?.id ?? null,
    available: !part || part.status === 'published',
    path: communityPath(storyId, part?.id),
  };
}
