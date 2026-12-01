import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Two pages, same as the original site: the public form (index.html) and the HSE team dashboard (admin.html).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: { input: { main: resolve(__dirname, 'index.html'), admin: resolve(__dirname, 'admin.html') } },
  },
});
