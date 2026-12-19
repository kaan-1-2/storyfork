import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvironment, readConfig } from '../backend/src/config.js';
import { createPool } from '../backend/src/repositories/database.js';

const migrationsDirectory = fileURLToPath(new URL('./migrations/', import.meta.url));

export async function migrate(pool, directory = migrationsDirectory) {
  const names = (await readdir(directory))
    .filter((name) => /^\d{3}_[a-z0-9_]+\.sql$/.test(name))
    .sort();
  if (new Set(names.map((name) => name.slice(0, 3))).size !== names.length)
    throw new Error('Migration numbers must be unique.');
  const client = await pool.connect();
  const applied = [];
  try {
    await client.query('SELECT pg_advisory_lock($1)', [748218313]);
    await client.query(
      'CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, checksum char(64) NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())',
    );
    for (const name of names) {
      const sql = await readFile(resolve(directory, name), 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');
      const existing = await client.query(
        'SELECT checksum FROM schema_migrations WHERE name = $1',
        [name],
      );
      if (existing.rowCount) {
        if (existing.rows[0].checksum !== checksum)
          throw new Error(`Applied migration changed: ${name}. Add a new migration instead.`);
        continue;
      }
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)', [
          name,
          checksum,
        ]);
        await client.query('COMMIT');
        applied.push(name);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
    return applied;
  } finally {
    try {
      await client.query('SELECT pg_advisory_unlock($1)', [748218313]);
    } finally {
      client.release();
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  loadEnvironment();
  let pool;
  try {
    pool = createPool(readConfig().databaseUrl);
    const applied = await migrate(pool);
    console.log(
      applied.length ? `Applied: ${applied.join(', ')}` : 'Database migrations are up to date.',
    );
  } catch {
    console.error(
      'Migration failed. Check configuration, database availability, and unchanged migration files.',
    );
    process.exitCode = 1;
  } finally {
    await pool?.end();
  }
}
