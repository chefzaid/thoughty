import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { localizedEntryPlugin } from './scripts/localizedEntryPlugin.ts';
import { searchEngineFilesPlugin } from './scripts/searchEngineFilesPlugin.ts';
import { serviceWorkerPlugin } from './scripts/serviceWorkerPlugin.ts';

// https://vite.dev/config/
export default defineConfig({
  // The service worker that keeps the app shell for offline use is written after each build (`/sw.js`),
  // the sitemap and robots.txt from the localized public pages, and the app's index.html in each of their languages.
  plugins: [react(), serviceWorkerPlugin(), searchEngineFilesPlugin(), localizedEntryPlugin()],
  // The book preview's PDF.js worker is an ES module; bundle it as one, served from the app's origin.
  worker: {
    format: 'es',
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Every UI string in both languages: loaded up front, cached apart from the app code.
          if (/[\\/]src[\\/]utils[\\/]translation[^\\/]*\.ts$/.test(id)) {
            return 'translations';
          }

          if (!id.includes('node_modules')) {
            return;
          }

          if (id.includes('chart.js') || id.includes('react-chartjs-2')) {
            return 'charts';
          }

          if (id.includes('react-datepicker') || id.includes('date-fns')) {
            return 'datepicker';
          }

          if (id.includes('@uiw/react-md-editor')) {
            return 'editor';
          }

          if (id.includes('react-router') || id.includes('@tanstack/react-query')) {
            return 'routing-data';
          }
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, './src'),
      '@components': resolve(import.meta.dirname, './src/components'),
      '@contexts': resolve(import.meta.dirname, './src/contexts'),
      '@utils': resolve(import.meta.dirname, './src/utils'),
      '@types': resolve(import.meta.dirname, './src/types'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Transform the app up front so the first page loads (and parallel browser tests) do not
    // all wait on on-demand compilation of the same modules.
    warmup: {
      clientFiles: ['./src/main.tsx', './src/routes/*.tsx', './src/components/**/*.tsx', '!./src/**/*.test.tsx'],
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        // The real-time socket (/api/realtime)
        ws: true,
        configure: (proxy) => {
          proxy.on('error', () => {
            // Silently ignore proxy errors (server not ready yet)
          });
        },
      },
    },
  },
});
