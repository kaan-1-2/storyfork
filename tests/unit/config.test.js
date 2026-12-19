import test from 'node:test';
import assert from 'node:assert/strict';
import { readConfig } from '../../backend/src/config.js';
import { assertSafeTestDatabase } from '../../database/test-safety.js';
import { readSeedOptions } from '../../database/seeds/demo.js';

const valid = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgresql://local:example@localhost/storyfork',
  SESSION_SECRET: 'a'.repeat(48),
  PUBLIC_ORIGIN: 'http://localhost:5173',
};

test('configuration validates required fields without disclosing connection credentials', () => {
  assert.equal(readConfig(valid).port, 3000);
  for (const env of [
    { ...valid, DATABASE_URL: 'not-a-url-with-private-password' },
    { ...valid, PORT: '3.5' },
    { ...valid, SESSION_SECRET: 'replace-with-at-least-32-random-bytes' },
    { ...valid, PUBLIC_ORIGIN: 'http://localhost:5173/untrusted' },
    { ...valid, NODE_ENV: 'production' },
  ]) {
    assert.throws(
      () => readConfig(env),
      (error) =>
        !error.message.includes('private-password') &&
        !error.message.includes(valid.SESSION_SECRET),
    );
  }
  assert.equal(
    readConfig({
      ...valid,
      NODE_ENV: 'production',
      PUBLIC_ORIGIN: 'https://storyfork.example.test',
    }).host,
    '0.0.0.0',
  );
});

test('integration database guard rejects missing, shared, and unsafe database names', () => {
  assert.throws(() => assertSafeTestDatabase(valid));
  assert.throws(() => assertSafeTestDatabase({ ...valid, TEST_DATABASE_URL: valid.DATABASE_URL }));
  assert.throws(() =>
    assertSafeTestDatabase({
      ...valid,
      DATABASE_URL: 'postgres://localhost/project_test',
      TEST_DATABASE_URL: 'postgres://other-host/project_test?sslmode=require',
    }),
  );
  assert.throws(() =>
    assertSafeTestDatabase({ ...valid, TEST_DATABASE_URL: 'postgres://localhost/production' }),
  );
  assert.equal(
    assertSafeTestDatabase({ ...valid, TEST_DATABASE_URL: 'postgres://localhost/storyfork_test' }),
    'postgres://localhost/storyfork_test',
  );
});

test('proxy trust is explicit and never accepts unrestricted forwarding', () => {
  assert.equal(readConfig(valid).trustProxy, false);
  assert.equal(readConfig({ ...valid, TRUST_PROXY: '1' }).trustProxy, 1);
  assert.equal(readConfig({ ...valid, TRUST_PROXY: 'loopback' }).trustProxy, 'loopback');
  for (const value of ['true', '2', '*'])
    assert.throws(() => readConfig({ ...valid, TRUST_PROXY: value }), /TRUST_PROXY/);
});

test('production seeds require explicit opt-in and real passwords', () => {
  const options = {
    NODE_ENV: 'production',
    DEMO_ADMIN_PASSWORD: 'seed-admin-test-only',
    DEMO_MEMBER_PASSWORD: 'seed-member-test-only',
  };
  assert.throws(() => readSeedOptions(options), /--allow-production/);
  assert.equal(
    readSeedOptions(options, { allowProduction: true }).adminEmail,
    'admin@example.test',
  );
  assert.throws(() =>
    readSeedOptions({
      ...options,
      NODE_ENV: 'test',
      DEMO_ADMIN_PASSWORD: 'replace-before-running-demo-seed',
    }),
  );
  assert.throws(() =>
    readSeedOptions({ ...options, NODE_ENV: 'test', DEMO_ADMIN_EMAIL: 'invalid' }),
  );
});
