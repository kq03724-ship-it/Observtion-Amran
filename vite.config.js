import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// One page, two views: the staff form ("/") and the supervisor dashboard ("/#dashboard"), each loaded on demand.
export default defineConfig({
  plugins: [react()],
  base: './',  // relative paths: works at a domain root, under a sub-path (GitHub Pages) and inside the app
  build: { target: 'es2020', chunkSizeWarningLimit: 900 },
});
