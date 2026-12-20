import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    // Zustand diproses vitest agar mock 'react' di tes render ikut berlaku.
    server: { deps: { inline: ['zustand'] } },
  },
});
