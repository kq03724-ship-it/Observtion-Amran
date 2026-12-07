// Builds each page as ONE classic script (not an ES module), so the pages also work when opened straight from a folder (file://),
// where browsers block module scripts. On Vercel / any web host they work the same.
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

const classicHtml = () => ({
  name: 'classic-html',
  transformIndexHtml: { order: 'post', handler: html => html.replace(/<script type="module" crossorigin/g, '<script defer').replace(/ crossorigin/g, '') },
});

const pages = ['index', 'admin'];
for (const [i, name] of pages.entries()) {
  await build({
    configFile: false, base: './', plugins: [react(), classicHtml()], logLevel: 'warn',
    build: {
      outDir: 'dist', emptyOutDir: i === 0, chunkSizeWarningLimit: 1500,
      rollupOptions: {
        input: resolve(name + '.html'),
        output: { format: 'iife', inlineDynamicImports: true, entryFileNames: `assets/${name}.js`, assetFileNames: `assets/${name}[extname]` },
      },
    },
  });
}

// One public page: index.html shows the form; "#admin" loads the control dashboard bundle instead (the two never mix their styles).
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
let html = readFileSync('dist/index.html', 'utf8');
html = html.replace('  <script defer src="./assets/index.js"></script>\n', '').replace('<script src="config.js"></script>',
  `<script src="config.js"></script>
<script>
(function () {
  var admin = location.hash === '#admin';
  if (admin) { document.title = 'HSE Observations Center · AMRAN'; document.documentElement.lang = 'ar'; document.documentElement.dir = 'rtl'; }
  window.addEventListener('hashchange', function () { location.reload(); });
  var s = document.createElement('script');
  s.src = admin ? './assets/admin.js' : './assets/index.js';
  document.body.appendChild(s);
})();
</script>`);
writeFileSync('dist/index.html', html);
// Old bookmarks to admin.html keep working.
writeFileSync('dist/admin.html', '<!doctype html><meta charset="utf-8"><title>AMRAN HSE</title><script>location.replace("./index.html#admin")</script>');
console.log('built:', pages.join(', '), '(single page)');
