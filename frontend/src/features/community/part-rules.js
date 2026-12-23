import { translate } from '../../i18n/translate.js';

export const PART_LIMITS = { titleMax: 120, bodyMin: 80, bodyMax: 3000, maxDepth: 20 };

export function validatePart({ title, body }) {
  const errors = {};
  const cleanTitle = title.trim();
  const cleanBody = body.trim();

  if (cleanTitle.length < 1) errors.title = translate('Write the choice the next reader will see.');
  else if (cleanTitle.length > PART_LIMITS.titleMax)
    errors.title = translate('Keep the choice under {max} characters.', {
      max: PART_LIMITS.titleMax,
    });

  if (cleanBody.length < PART_LIMITS.bodyMin)
    errors.body = translate('Write at least {min} characters ({count} so far).', {
      min: PART_LIMITS.bodyMin,
      count: cleanBody.length,
    });
  else if (cleanBody.length > PART_LIMITS.bodyMax)
    errors.body = translate('Keep the continuation under {max} characters.', {
      max: PART_LIMITS.bodyMax,
    });

  return errors;
}
