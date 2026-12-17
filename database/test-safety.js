import { validateDatabaseUrl } from '../backend/src/config.js';

export function assertSafeTestDatabase(env = process.env) {
  const testUrl = validateDatabaseUrl(env.TEST_DATABASE_URL, 'TEST_DATABASE_URL');
  const databaseName = decodeURIComponent(testUrl.pathname.slice(1));
  if (!/^[a-zA-Z0-9_]+_test$/.test(databaseName)) {
    throw new Error('TEST_DATABASE_URL must name a dedicated database ending in _test.');
  }
  const normalUrl = validateDatabaseUrl(env.DATABASE_URL);
  if (decodeURIComponent(normalUrl.pathname) === decodeURIComponent(testUrl.pathname)) {
    throw new Error('The normal and test database names must differ.');
  }
  return env.TEST_DATABASE_URL;
}
