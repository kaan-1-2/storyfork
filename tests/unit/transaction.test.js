import test from 'node:test';
import assert from 'node:assert/strict';
import { withTransaction } from '../../backend/src/repositories/database.js';

test('a lost connection cannot mask the original transaction failure or release twice', async () => {
  const original = new Error('Operation failed');
  const releases = [];
  const client = {
    async query(sql) {
      if (sql === 'ROLLBACK') throw new Error('Connection closed');
    },
    release(error) {
      releases.push(error);
    },
  };
  await assert.rejects(
    withTransaction({ connect: async () => client }, async () => {
      throw original;
    }),
    (error) => error === original,
  );
  assert.deepEqual(releases, [original]);
});
