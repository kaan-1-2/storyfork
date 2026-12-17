import { AppError } from './errors.js';
import { validatePassword } from '../services/passwords.js';

export function authBody(mode) {
  return (req, _res, next) => {
    const allowed =
      mode === 'register' ? ['displayName', 'email', 'password'] : ['email', 'password'];
    const input = req.body;
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return next(
        new AppError(400, 'VALIDATION_ERROR', 'Provide a JSON object with the required fields.'),
      );
    }
    const details = Object.keys(input)
      .filter((key) => !allowed.includes(key))
      .map((field) => ({ field, code: 'UNKNOWN_FIELD', message: 'This field is not accepted.' }));
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      details.push({
        field: 'email',
        code: 'INVALID_EMAIL',
        message: 'Enter a valid email address.',
      });
    try {
      validatePassword(input.password);
    } catch {
      details.push({
        field: 'password',
        code: 'INVALID_PASSWORD',
        message: 'Use 8 to 72 UTF-8 bytes for your password.',
      });
    }
    const displayName = typeof input.displayName === 'string' ? input.displayName.trim() : '';
    if (mode === 'register' && ([...displayName].length < 3 || [...displayName].length > 40))
      details.push({
        field: 'displayName',
        code: 'INVALID_LENGTH',
        message: 'Use 3 to 40 characters for your display name.',
      });
    if (details.length)
      return next(
        new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', details),
      );
    req.validatedBody = {
      email,
      password: input.password,
      ...(mode === 'register' ? { displayName } : {}),
    };
    next();
  };
}
