import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import type { BrowserContext, Page } from '@playwright/test';
import { shellReferences } from '../../src/serviceWorker/serviceWorkerCore';

const WORKER_ENTRY = resolve(dirname(fileURLToPath(import.meta.url)), '../../src/serviceWorker/sw.ts');

const bundles = new Map<string, Promise<string>>();

/**
 * The app's service worker (`src/serviceWorker/sw.ts`), bundled as `scripts/serviceWorkerPlugin.ts` bundles
 * it into a production build's `/sw.js`, keeping `index.html` and the files it loads (`precache`): none on the
 * dev server (E2E_DEV=1), whose `index.html` loads `/src/main.tsx`, and the build's scripts and styles on the
 * e2e build. The worker refuses to install from a shell that loads a file it does not keep.
 */
function bundledWorker(precache: readonly string[]): Promise<string> {
  const key = JSON.stringify(precache);
  let bundle = bundles.get(key);
  if (!bundle) {
    bundle = build({
      entryPoints: [WORKER_ENTRY],
      bundle: true,
      write: false,
      format: 'iife',
      target: 'es2022',
      logLevel: 'warning',
      define: {
        __THOUGHTY_SW_VERSION__: JSON.stringify('e2e'),
        __THOUGHTY_SW_PRECACHE__: key,
      },
    }).then((result) => result.outputFiles[0].text);
    bundles.set(key, bundle);
  }
  return bundle;
}

/**
 * Serves the app's service worker at `/sw.js` (the dev server has none, and the e2e build's would keep every
 * font and icon too), then registers it from the page already open and waits until it controls the page, as a
 * production build's worker does after the first visit. Resolves with the files it keeps beside `index.html`.
 */
export async function installServiceWorker(page: Page, context: BrowserContext): Promise<string[]> {
  const shell = await page.evaluate(async () => (await fetch('/index.html', { cache: 'no-store' })).text());
  const precache = shellReferences(shell);
  const script = await bundledWorker(precache);
  await context.route('**/sw.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: script }));
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  return precache;
}

/** Every request the worker's caches hold, as paths with their query. */
export function cachedRequests(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const paths: string[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        const url = new URL(request.url);
        paths.push(`${url.pathname}${url.search}`);
      }
    }
    return paths;
  });
}
