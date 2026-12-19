import bcrypt from 'bcryptjs';

export function validatePassword(password) {
  const bytes = typeof password === 'string' ? Buffer.byteLength(password, 'utf8') : 0;
  if (bytes < 8 || bytes > 72) {
    throw new Error('Passwords must contain 8 to 72 UTF-8 bytes.');
  }
}

export async function hashPassword(password) {
  validatePassword(password);
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, hash) {
  try {
    validatePassword(password);
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}
