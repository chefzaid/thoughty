import { defineConfig } from '@playwright/test';

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
const isCi = Boolean(env.CI);
/**
 * `E2E_DEV=1` runs the specs on the Vite dev server (`npm run dev`, reused when one is already running),
 * as they all ran before: the app as ~590 modules transformed on request, which made each test take about twice
 * as long (6.0s against 3.3s on average). By default they run on a development build served by `vite preview`
 * (`scripts/e2e-server.mjs`): the same code, React's development build and `<StrictMode>` included, in
 * bundled chunks (docs/testing.md › Browser Tests).
 */
const onDevServer = env.E2E_DEV === '1';
/** The Vite dev server on the specs' address, or the one already running there. */
export const devServer = {
  command: 'npm run dev -- --host 127.0.0.1',
  port: 5173,
  reuseExistingServer: true,
  timeout: 30000,
};
/**
 * Recording a trace makes the browser serialize the DOM before and after every action of every test, failed or
 * not: it cost 13% of a run (docs/testing.md › Run time). Off by default; `E2E_TRACE=1` keeps the trace of each
 * failed test, and CI records one on a failed test's first retry. Either way it holds DOM snapshots before and
 * after each action, network, console and sources, but not the screencast filmstrip, which costs each browser a
 * frame stream for the whole test (with more workers than cores a fresh worker's page load took 9.8s with it and
 * 6.3s without).
 */
const traceDetails = { screenshots: false, snapshots: true, sources: true } as const;
function traceMode() {
  if (env.E2E_TRACE === '1') return { mode: 'retain-on-failure', ...traceDetails } as const;
  if (isCi) return { mode: 'on-first-retry', ...traceDetails } as const;
  return 'off' as const;
}

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  expect: {
    timeout: 10000,
  },
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 2 : 0,
  // One worker per core on the e2e build, which leaves the browsers most of the machine (docs/testing.md ›
  // Run time); half the cores on the dev server, whose module transforms compete with them. CI passes --workers.
  workers: isCi ? 2 : onDevServer ? undefined : '100%',
  reporter: isCi
    ? [
        ['list'],
        ['junit', { outputFile: 'test-results/playwright-junit.xml' }],
        ['html', { open: 'never' }],
      ]
    : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
    browserName: 'chromium',
    channel: 'chromium',
    // Signed-out pages follow the browser's language and the system theme: the specs run as an English
    // browser on a dark system unless they ask for another
    locale: 'en-US',
    colorScheme: 'dark',
    trace: traceMode(),
    screenshot: 'only-on-failure',
  },
  webServer: onDevServer
    ? devServer
    : {
        // Builds first when the app changed since the last run (about 10s), then serves the build.
        // Never a server already on the port: a dev server there would run the specs on other code.
        command: 'node scripts/e2e-server.mjs',
        port: 5173,
        reuseExistingServer: false,
        timeout: 120000,
      },
});
