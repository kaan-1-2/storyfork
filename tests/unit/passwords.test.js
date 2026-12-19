import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import {
  hashPassword,
  verifyPassword,
  validatePassword,
} from '../../backend/src/services/passwords.js';

test('password hashing is salted, preserves whitespace, and rejects oversized UTF-8 input', async () => {
  const password = ` ${randomBytes(12).toString('hex')} `;
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.notEqual(first, second);
  assert.ok(await verifyPassword(password, first));
  assert.equal(await verifyPassword(password.trim(), first), false);
  assert.equal(await verifyPassword('wrong-password', first), false);
  assert.throws(() => validatePassword('a'.repeat(73)));
  assert.throws(() => validatePassword('ş'.repeat(37)));
  assert.equal(await verifyPassword('ş'.repeat(37), first), false);
});
