export function validateGraph(story, chapters, choices) {
  const issues = [];
  const chapterMap = new Map(chapters.map((chapter) => [chapter.id, chapter]));

  const outgoing = new Map(chapters.map((chapter) => [chapter.id, []]));

  function addIssue(field, resourceId, code, message) {
    issues.push({ field, resourceId, code, message });
  }

  if (!chapterMap.has(story.startChapterId)) {
    addIssue('startChapterId', story.id, 'MISSING_START', 'Select a valid starting chapter.');
  }

  if (!chapters.some((chapter) => chapter.isEnding)) {
    addIssue('chapters', story.id, 'NO_ENDING', 'The story must contain at least one ending.');
  }

  for (const choice of choices) {
    if (
      !chapterMap.has(choice.chapterId) ||
      !chapterMap.has(choice.targetChapterId) ||
      choice.chapterId === choice.targetChapterId
    ) {
      addIssue('targetChapterId', choice.id, 'INVALID_TARGET', 'Choice target is invalid.');

      continue;
    }

    outgoing.get(choice.chapterId).push(choice);
  }

  for (const chapter of chapters) {
    const links = outgoing.get(chapter.id);

    if (chapter.isEnding && links.length > 0) {
      addIssue(
        'choices',
        chapter.id,
        'ENDING_HAS_CHOICES',
        'Ending chapters cannot have outgoing choices.',
      );
    }

    if (!chapter.isEnding && (links.length < 1 || links.length > 3)) {
      addIssue(
        'choices',
        chapter.id,
        'INVALID_CHOICE_COUNT',
        'Normal chapters must have one to three choices.',
      );
    }
  }

  const reachable = new Set();

  function visit(id) {
    if (reachable.has(id) || !chapterMap.has(id)) {
      return;
    }

    reachable.add(id);

    for (const choice of outgoing.get(id)) {
      visit(choice.targetChapterId);
    }
  }

  visit(story.startChapterId);

  for (const chapter of chapters) {
    if (!reachable.has(chapter.id)) {
      addIssue(
        'chapters',
        chapter.id,
        'UNREACHABLE_CHAPTER',
        'This chapter cannot be reached from the start.',
      );
    }
  }

  const visiting = new Set();
  const completed = new Map();

  function allPathsEnd(id) {
    if (visiting.has(id)) {
      addIssue('choices', id, 'CYCLE', 'The story contains a circular path.');

      return false;
    }

    if (completed.has(id)) {
      return completed.get(id);
    }

    const chapter = chapterMap.get(id);
    const links = outgoing.get(id);

    if (!chapter) return false;

    visiting.add(id);

    let valid;

    if (chapter.isEnding) {
      valid = links.length === 0;
    } else {
      valid = links.length > 0;

      for (const choice of links) {
        if (!allPathsEnd(choice.targetChapterId)) {
          valid = false;
        }
      }
    }

    visiting.delete(id);
    completed.set(id, valid);

    return valid;
  }

  for (const chapter of chapters) {
    if (!allPathsEnd(chapter.id)) {
      addIssue(
        'chapters',
        chapter.id,
        'PATH_WITHOUT_ENDING',
        'Not every path from this chapter reaches an ending.',
      );
    }
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}
