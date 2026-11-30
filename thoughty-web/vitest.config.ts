import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@components': resolve(__dirname, './src/components'),
      '@contexts': resolve(__dirname, './src/contexts'),
      '@utils': resolve(__dirname, './src/utils'),
      '@types': resolve(__dirname, './src/types'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.{test,spec}.{js,jsx,ts,tsx}'],
    testTimeout: 30000,
    pool: 'threads',
    // A thread per core: the main process mostly waits on them. 247s with Vitest's default of one fewer, 213s
    // with every core, on four (docs/testing.md › Run time). CI passes --maxWorkers itself.
    maxWorkers: '100%',
    // Node 26 defines localStorage and sessionStorage on globalThis (undefined without
    // --localstorage-file), so the jsdom environment would not install its own.
    execArgv: ['--no-experimental-webstorage'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        'src/test/',
        'src/**/*.test-helpers.{ts,tsx}',
        'src/main.tsx',
        // The service worker's entry: only wires `serviceWorkerCore` to its global scope
        'src/serviceWorker/sw.ts',
        // The speech-recognition worker's entry: only wires `speechWorkerCore` to the worker's messages
        'src/services/speech/speechWorker.ts',
        'src/App.tsx',
        'src/contexts/AuthContext.tsx',
        'src/hooks/useAppState.ts',
        'src/components/DiaryManager/DiaryManager.tsx',
        'src/components/EntriesList/EntriesList.tsx',
        'src/components/ProfilePage/ProfilePage.tsx',
        'src/components/ProfilePictureEditor/ProfilePictureEditor.tsx',
        'src/services/api/index.ts',
        '*.config.ts',
        'src/types/',
      ],
      thresholds: process.env.COVERAGE_POLICY_REPORT_ONLY === 'true'
        ? undefined
        : {
            global: {
              branches: 80,
              functions: 70,
              lines: 90,
              statements: 80,
            },
          },
    },
  },
});
