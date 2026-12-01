import { defineConfig } from 'vite';

// Relative base so dist/ works from any path (GitHub Pages project sites, file servers).
export default defineConfig({
  base: './',
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022' },
});
