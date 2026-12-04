import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { host: true, port: 5173, strictPort: false },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  // (a busy machine: the world-building setup hooks run in 3 s alone and past 10 s beside a night's shoots)
  test: { include: ['src/**/*.test.ts'], environment: 'node', hookTimeout: 60000, testTimeout: 30000 },
} as never);
