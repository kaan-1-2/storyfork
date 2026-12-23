import { AppError } from '../middleware/errors.js';
import { createStoryCoverRepository } from '../repositories/story-covers.js';
import { validateId } from './branching.js';

export const MAX_COVER_BYTES = 1024 * 1024;

// The first bytes tell what a file really is; its name and declared type can be anything.
export function imageType(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 100) return null;
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'))) return 'image/png';
  if (
    bytes.subarray(0, 4).toString('latin1') === 'RIFF' &&
    bytes.subarray(8, 12).toString('latin1') === 'WEBP'
  )
    return 'image/webp';
  return null;
}

export function createStoryCoverService(pool) {
  const repository = createStoryCoverRepository(pool);

  return {
    save(storyId, userId, image) {
      validateId(storyId);
      const contentType = imageType(image);
      if (!contentType)
        throw new AppError(400, 'VALIDATION_ERROR', 'Send a JPEG, PNG or WebP picture.', [
          { field: 'cover', code: 'INVALID_IMAGE', message: 'Send a JPEG, PNG or WebP picture.' },
        ]);
      return repository.save(storyId, userId, { contentType, image });
    },
    remove: (storyId, userId) => repository.remove(validateId(storyId), userId),
    find: (storyId, userId) => repository.find(validateId(storyId), userId ?? null),
  };
}
