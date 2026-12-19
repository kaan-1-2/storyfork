import { hashPassword, verifyPassword } from './passwords.js';
import { userRepository, privateUser } from '../repositories/users.js';
import { AppError } from '../middleware/errors.js';

// Valid bcrypt hash used only to equalize the unknown-email password-check path.
const dummyHash = '$2b$12$7Ggjwef4J8aqdOJAdFy.9u/0iyvflcSsYcy.NIu9T79g9tKd3Q3cO';

export function authenticationService(pool) {
  const users = userRepository(pool);
  return {
    async register(input) {
      const passwordHash = await hashPassword(input.password);
      try {
        return privateUser(await users.create({ ...input, passwordHash }));
      } catch (error) {
        if (error.code === '23505' && error.constraint === 'users_email_key') {
          throw new AppError(409, 'EMAIL_IN_USE', 'An account already uses this email address.');
        }
        throw error;
      }
    },
    async login({ email, password }) {
      const row = await users.findByEmail(email);
      const valid = await verifyPassword(password, row?.password_hash || dummyHash);
      if (!row || !valid)
        throw new AppError(401, 'INVALID_CREDENTIALS', 'The email or password is incorrect.');
      return privateUser(row);
    },
  };
}
