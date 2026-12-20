import { defineConfig } from 'vite';

export default defineConfig({
  server: { port: 7391, strictPort: true },
  preview: { port: 7392, strictPort: true }
});
