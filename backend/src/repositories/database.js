
import pg from 'pg';

export function createPool(databaseUrl, overrides = {}) {
  return new pg.Pool({
    connectionString: databaseUrl,
    max: 10,
    connectionTimeoutMillis: 2000,
    query_timeout: 5000,
    idleTimeoutMillis: 10000,
    ...overrides,
  });
}

export async function withTransaction(pool, operation) {
  const client = await pool.connect();
  let releaseError;

  try {
    await client.query('BEGIN');

    const result = await operation(client);

    await client.query('COMMIT');

    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Preserve the original failure when a disconnected client cannot roll back.
      releaseError = error;
    }

    throw error;
  } finally {
    client.release(releaseError);
  }
}
