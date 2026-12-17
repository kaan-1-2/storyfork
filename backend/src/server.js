import { loadEnvironment, readConfig } from './config.js';
import { createPool } from './repositories/database.js';
import { createApp } from './app.js';

loadEnvironment();

try {
  const config = readConfig();
  const pool = createPool(config.databaseUrl);
  pool.on('error', () => console.error('An idle database connection failed.'));
  const app = createApp({ pool, config });
  const server = app.listen(config.port, config.host, () => {
    console.log(`StoryFork API listening on http://${config.host}:${config.port}`);
  });
  server.on('error', () => {
    console.error('Unable to start the HTTP server. Check HOST and PORT.');
    void pool.end().finally(() => process.exit(1));
  });
  let closing = false;
  function shutdown() {
    if (closing) return;
    closing = true;
    app.locals.closeAuthentication();
    const timeout = setTimeout(() => process.exit(1), 10000);
    timeout.unref();
    server.close(
      () =>
        void pool.end().finally(() => {
          clearTimeout(timeout);
          process.exit(0);
        }),
    );
  }
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
