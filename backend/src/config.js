import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

export const projectRoot = fileURLToPath(new URL('../../', import.meta.url));

export function loadEnvironment() {
  dotenv.config({ path: new URL('../../.env', import.meta.url), quiet: true });
}

export function validateDatabaseUrl(value, name = 'DATABASE_URL') {
  try {
    const url = new URL(value);
    if (
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      !url.hostname ||
      !url.pathname ||
      url.pathname === '/'
    ) {
      throw new Error();
    }
    return url;
  } catch {
    throw new Error(`${name} must be a valid PostgreSQL connection URL with a database name.`);
  }
}

export function readConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    throw new Error('NODE_ENV must be development, test, or production.');
  }
  validateDatabaseUrl(env.DATABASE_URL);
  const port = env.PORT || '3000';
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535.');
  }
  if (
    !env.SESSION_SECRET ||
    env.SESSION_SECRET.length < 32 ||
    env.SESSION_SECRET.startsWith('replace-')
  ) {
    throw new Error('SESSION_SECRET must contain at least 32 random characters.');
  }
  let origin;
  try {
    origin = new URL(env.PUBLIC_ORIGIN);
    if (
      !['http:', 'https:'].includes(origin.protocol) ||
      origin.username ||
      origin.password ||
      origin.pathname !== '/' ||
      origin.search ||
      origin.hash
    )
      throw new Error();
    if (nodeEnv === 'production' && origin.protocol !== 'https:') throw new Error();
  } catch {
    throw new Error('PUBLIC_ORIGIN must be an origin without a path, using HTTPS in production.');
  }
  const trustProxy = env.TRUST_PROXY || 'false';
  if (!['false', '1', 'loopback'].includes(trustProxy)) {
    throw new Error(
      'TRUST_PROXY must be false, 1, or loopback; unrestricted proxy trust is not supported.',
    );
  }
  return {
    nodeEnv,
    port: Number(port),
    host: env.HOST || (nodeEnv === 'production' ? '0.0.0.0' : '127.0.0.1'),
    databaseUrl: env.DATABASE_URL,
    sessionSecret: env.SESSION_SECRET,
    publicOrigin: origin.origin,
    trustProxy: trustProxy === '1' ? 1 : trustProxy === 'loopback' ? 'loopback' : false,
  };
}
