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
  choices: currentChoices,
  taken,
  readers,
}) {
  // A story can change between releases. This run keeps the way it really went, even where the
  // same choice leads somewhere else for new readers.
  const reachedInRun = new Map(
    taken.filter((entry) => entry.inThisRun).map((entry) => [entry.choiceId, entry.reached]),
  );
  const choices = currentChoices.map((choice) => ({
    ...choice,
    to: reachedInRun.get(choice.id) ?? choice.to,
  }));

  const depths = new Map([[startChapterId, 0]]);
  for (const [chapterId, depth] of depths) {
    for (const choice of choices) {
      if (choice.from === chapterId && !depths.has(choice.to)) depths.set(choice.to, depth + 1);
    }
  }

  const ownChoices = new Map();
  for (const { choiceId, inThisRun } of taken)
    ownChoices.set(choiceId, inThisRun || ownChoices.get(choiceId) === true);
  const visited = new Set([startChapterId, currentChapterId]);
  const known = new Set(visited);
  const choicesById = new Map(choices.map((choice) => [choice.id, choice]));
  for (const { choiceId, inThisRun, reached } of taken) {
    const { from } = choicesById.get(choiceId);
    known.add(from).add(reached);
    if (inThisRun) visited.add(from).add(reached);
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
