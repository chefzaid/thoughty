/**
 * The web server of the Playwright run (`playwright.config.ts`): the app built once, then served by
 * `vite preview` on the dev server's address (127.0.0.1:5173, with the same `/api` proxy), so each test's
 * page loads a few bundled chunks instead of the dev server's ~590 modules transformed on request.
 *
 * The build is a development build (`NODE_ENV=development`, mode `development`), like the dev server's code:
 * React's development build, so `<StrictMode>` still mounts every component twice and runs its effects
 * twice, `import.meta.env.DEV` is true and `PROD` false (no service worker registered, no Keycloak sign-in).
 * It is not minified and has source maps, so a trace or a stack reads as the source does.
 *
 * The build is kept in `node_modules/.cache/e2e-build` with a hash of everything it was built from (`src`
 * without its unit tests, `public`, `index.html`, the Vite, TypeScript, Tailwind and PostCSS configs, the
 * build's plugins and the lock file), and reused while that hash is unchanged: a run of one spec after
 * another rebuilds only when the app changed. `E2E_REBUILD=1` builds anyway.
 */
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const OUT_DIR = join(ROOT, 'node_modules', '.cache', 'e2e-build');
const HASH_FILE = join(OUT_DIR, '.inputs-hash');
const INPUT_DIRS = ['src', 'public'];
const INPUT_FILES = [
  'index.html',
  'vite.config.ts',
  'tsconfig.json',
  'tailwind.config.ts',
  'postcss.config.js',
  'package-lock.json',
  'scripts/serviceWorkerPlugin.ts',
  'scripts/searchEngineFilesPlugin.ts',
  'scripts/localizedEntryPlugin.ts',
  'scripts/e2e-server.mjs',
];
/** Unit tests and their helpers: never part of the app's bundle. */
const NOT_BUILT = /(\.test\.[cm]?[jt]sx?$|\.test-helpers\.[jt]sx?$|\.test-utils\.[jt]sx?$|^src\/test\/)/;

async function listFiles(dir) {
  const entries = await readdir(join(ROOT, dir), { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => relative(ROOT, join(entry.parentPath, entry.name)).split('\\').join('/'))
    .filter((path) => !NOT_BUILT.test(path));
}

async function readOptional(path) {
  try {
    return await readFile(path);
  } catch {
    return null;
  }
}

/** One hash of every input's path and contents, in a stable order. */
async function inputsHash() {
  const dirFiles = (await Promise.all(INPUT_DIRS.map(listFiles))).flat();
  const envFiles = (await readdir(ROOT)).filter((name) => name.startsWith('.env'));
  const hash = createHash('sha256');
  for (const path of [...dirFiles, ...INPUT_FILES, ...envFiles].sort()) {
    hash.update(`${path}\0`);
    hash.update((await readOptional(join(ROOT, path))) ?? '<missing>');
    hash.update('\0');
  }
  return hash.digest('hex');
}

// Set before Vite loads: it decides React's build and `import.meta.env.DEV`/`PROD` from it
process.env.NODE_ENV = 'development';
const { build, preview } = await import('vite');

const hash = await inputsHash();
const builtHash = (await readOptional(HASH_FILE))?.toString();
if (process.env.E2E_REBUILD === '1' || builtHash !== hash) {
  const started = Date.now();
  await build({
    root: ROOT,
    mode: 'development',
    logLevel: 'warn',
    build: {
      outDir: OUT_DIR,
      emptyOutDir: true,
      minify: false,
      sourcemap: true,
      reportCompressedSize: false,
      // Not the slow-plugin warnings (the PDF.js and speech workers' bundling) in every Playwright run's output
      rolldownOptions: { checks: { bundlerTimings: false } },
    },
    worker: { rolldownOptions: { checks: { bundlerTimings: false } } },
  });
  await writeFile(HASH_FILE, hash);
  console.log(`e2e build written in ${((Date.now() - started) / 1000).toFixed(1)}s`);
} else {
  console.log('e2e build is up to date');
}

const server = await preview({
  root: ROOT,
  mode: 'development',
  logLevel: 'warn',
  build: { outDir: OUT_DIR },
  preview: { host: '127.0.0.1', port: 5173, strictPort: true },
});
console.log(`e2e build served at ${server.resolvedUrls?.local[0] ?? 'http://127.0.0.1:5173/'}`);
