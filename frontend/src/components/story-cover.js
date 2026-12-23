// The picture of a story: the author's own one, a cover from our catalogue, or null.
export function coverOf(story, covers = []) {
  return story.coverUrl ?? covers.find((item) => item.key === story.coverKey)?.url ?? null;
}
