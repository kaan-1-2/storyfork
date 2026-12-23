// Shares are shown only when enough people have stood at the same fork, so that a number
// never tells what one particular reader did.
export const MINIMUM_READERS = 5;

// Draws the map of a story as far as one reader may see it. Places that the reader has never
// been to keep their position but not their title, and only forks that the reader has stood
// at show their labels, so the map makes curious without giving the story away.
export function buildFateMap({
  startChapterId,
  currentChapterId,
  chapters,
  choices,
  taken,
  readers,
}) {
  const depths = new Map([[startChapterId, 0]]);
  for (const [chapterId, depth] of depths) {
    for (const choice of choices) {
      if (choice.from === chapterId && !depths.has(choice.to)) depths.set(choice.to, depth + 1);
    }
  }

  const ownChoices = new Map(taken.map((entry) => [entry.choiceId, entry.inThisRun]));
  const visited = new Set([startChapterId, currentChapterId]);
  const known = new Set(visited);
  for (const choice of choices) {
    if (!ownChoices.has(choice.id)) continue;
    known.add(choice.from).add(choice.to);
    if (ownChoices.get(choice.id)) visited.add(choice.from).add(choice.to);
  }

  const readersByChoice = new Map(readers.map((entry) => [entry.choiceId, entry.readers]));
  const readersByFork = new Map();
  for (const choice of choices) {
    const count = readersByChoice.get(choice.id) ?? 0;
    readersByFork.set(choice.from, (readersByFork.get(choice.from) ?? 0) + count);
  }

  return {
    currentChapterId,
    nodes: chapters
      .filter((chapter) => depths.has(chapter.id))
      .map((chapter) => ({
        id: chapter.id,
        depth: depths.get(chapter.id),
        isEnding: chapter.isEnding,
        visited: visited.has(chapter.id),
        known: known.has(chapter.id),
        title: known.has(chapter.id) ? chapter.title : null,
      })),
    edges: choices
      .filter((choice) => depths.has(choice.from))
      .map((choice) => {
        const atFork = readersByFork.get(choice.from);
        const seen = known.has(choice.from);
        return {
          id: choice.id,
          from: choice.from,
          to: choice.to,
          taken: ownChoices.get(choice.id) === true,
          known: ownChoices.has(choice.id),
          label: seen ? choice.label : null,
          share:
            seen && atFork >= MINIMUM_READERS
              ? Math.round(((readersByChoice.get(choice.id) ?? 0) / atFork) * 100)
              : null,
        };
      }),
  };
}
