import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// The API accepts writes only from PUBLIC_ORIGIN, so a page opened as "localhost" could be read
// but nobody could sign up or sign in there. Send it to the address that works.
function oneLocalAddress(publicOrigin) {
  return {
    name: 'one-local-address',
    apply: 'serve',
    configureServer(server) {
      if (!URL.canParse(publicOrigin)) return;
      const { hostname, port, origin } = new URL(publicOrigin);
      if (hostname !== '127.0.0.1') return;
      server.middlewares.use((req, res, next) => {
        const page = req.method === 'GET' && req.headers.accept?.includes('text/html');
        if (!page || req.headers.host !== `localhost:${port}`) return next();
        res.writeHead(302, { Location: origin + req.url }).end();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const env = loadEnv(mode, root, '');
  return {
    plugins: [oneLocalAddress(env.PUBLIC_ORIGIN), react(), tailwindcss()],
    envDir: root,
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      proxy: { '/api': { target: `http://127.0.0.1:${env.PORT || 3000}`, changeOrigin: false } },
    },
    build: { sourcemap: mode !== 'production' },
  };
});
