import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const root = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
  root,
  plugins: [{
    name: 'serve-marketplace-at-root',
    configureServer(server) {
      server.middlewares.use((request, _, next) => {
        if (request.url === '/' || request.url?.startsWith('/?')) {
          request.url = '/marketplace/index.html' + request.url.slice(1);
        }
        next();
      });
    },
  }, react()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: ['marketplace', 'account', 'messages', 'auth'].map((page) => `${root}/${page}/index.html`),
    },
  },
});
