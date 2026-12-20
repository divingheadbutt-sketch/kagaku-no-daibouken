import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

// base: './' so the built files work from any static host path (GitHub Pages etc.)
export default defineConfig({
  base: './',
  plugins: [preact()],
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
