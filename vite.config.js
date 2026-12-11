import { defineConfig } from 'vite';
import { PAGES } from './src/pages.js';

// the home page plus one designer page per product (made by scripts/pages.mjs)
const input = { home: 'index.html', ...Object.fromEntries(Object.values(PAGES).map(p => [p.slug, p.slug + '/index.html'])) };

export default defineConfig({
  // relative paths, so the built site works from any folder (e.g. GitHub Pages /createforprint/)
  base: './',
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['manifold-3d'] },
  server: { port: 5178, open: false, watch: { usePolling: true, interval: 300 } },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, rollupOptions: { input } }, // three.js makes one big chunk; that is fine
  preview: { port: 4178 },
});
