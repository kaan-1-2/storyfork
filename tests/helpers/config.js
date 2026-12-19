import { randomBytes } from 'node:crypto';

export function testConfig(overrides = {}) {
  return {
    nodeEnv: 'test',
    sessionSecret: randomBytes(40).toString('hex'),
    publicOrigin: 'http://localhost:5173',
    trustProxy: false,
    ...overrides,
  };
}
