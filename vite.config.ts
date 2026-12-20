import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';

process.env.VITE_APP_VERSION = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
).version;

export default defineConfig({
  server: { port: 7391, strictPort: true },
  preview: { port: 7392, strictPort: true },
  build: {
    rollupOptions: {
      input: {
        app: resolve('index.html'),
        about: resolve('about/index.html'),
        changelog: resolve('changelog/index.html'),
        shortcuts: resolve('shortcuts/index.html'),
      },
    },
  },
});
