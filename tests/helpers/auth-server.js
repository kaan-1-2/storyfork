import { createApp } from '../../backend/src/app.js';
import { createPool } from '../../backend/src/repositories/database.js';

const schema = process.env.STORYFORK_TEST_SCHEMA;
if (!/^sf(?:02|09)_[a-f0-9]{32}$/.test(schema || ''))
  throw new Error('A generated authentication or personal-area test schema is required.');
const pool = createPool(process.env.TEST_DATABASE_URL, {
  options: `-c search_path=${schema},public`,
});
const app = createApp({
  pool,
  config: {
    nodeEnv: 'test',
    sessionSecret: process.env.STORYFORK_TEST_SECRET,
    publicOrigin: 'http://localhost:5173',
    trustProxy: false,
  },
  authOptions: { schemaName: schema },
});
const server = app.listen(0, '127.0.0.1', () => process.send({ port: server.address().port }));
process.on('SIGTERM', () => {
  app.locals.closeAuthentication();
  server.close(() => void pool.end().then(() => process.exit(0)));
});
