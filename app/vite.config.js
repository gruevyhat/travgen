import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const { version } = JSON.parse(readFileSync('./package.json', 'utf-8'));

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  plugins: [react()],
  base: '/travgen/',
  build: {
    outDir: '../docs',
    emptyOutDir: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    testTimeout: 15000,
  },
});
