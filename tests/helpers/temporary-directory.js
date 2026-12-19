import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

export async function removeTemporaryDirectory(directory) {
  const root = path.resolve(tmpdir());
  const target = path.resolve(directory);
  if (!target.startsWith(`${root}${path.sep}`) || !path.basename(target).startsWith('storyfork-')) {
    throw new Error('Refusing to remove a directory outside the StoryFork temporary-file area.');
  }
  await rm(target, { recursive: true, force: true });
}
