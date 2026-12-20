import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  server: { port: 7391, strictPort: true },
  preview: { port: 7392, strictPort: true },
  build: {
    rollupOptions: {
      input: {
        app: resolve('index.html'),
        about: resolve('about/index.html'),
        changelog: resolve('changelog/index.html')
      }
    }
  }
});
