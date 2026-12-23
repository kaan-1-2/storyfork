export const librarySections = ['favorites', 'progress', 'bookmarks'];

export function readPage(value) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 1 ? n : 1;
}
export function readLibraryLocation(params) {
  const section = librarySections.includes(params.get('section'))
    ? params.get('section')
    : 'favorites';
  return { section, page: readPage(params.get(`${section}Page`)), pageKey: `${section}Page` };
}
export function positionIsSaved(entry, partId) {
  return Boolean(entry) && entry.partId === (partId ?? null) && !entry.partUnavailable;
}

// Use the contracted paginated library rather than an invented public saved-state field.
export async function findSavedEntry(client, section, resourceId, signal) {
  for (let page = 1; ; page += 1) {
    const result = await client.listLibrary(section, { page, pageSize: 50 }, { signal });
    const found = result.data.find(
      (row) => (section === 'favorites' ? row.id : row.story.id) === resourceId,
    );
    if (found) return found;
    if (page >= result.pagination.totalPages) return null;
  }
}

export function dateLabel(value, locale = 'en') {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(value));
}
