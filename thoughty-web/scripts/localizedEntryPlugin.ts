import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect, Plugin } from 'vite';
import {
  entryHtmlFile,
  entryLanguageForPath,
  LOCALIZED_ENTRY_LANGUAGES,
  localizeEntryHtml,
} from '../src/utils/localizedEntryHtml.ts';

/** A page load (not a file) under a language's prefix, answered with that language's `index.html`, as NGINX does. */
function servePreviewEntry(request: IncomingMessage, _response: ServerResponse, next: Connect.NextFunction): void {
  const [path = '', query] = (request.url ?? '').split('?');
  const language = entryLanguageForPath(path);
  const isPage = (request.method === 'GET' || request.method === 'HEAD') && !/\.[a-z0-9]+$/i.test(path);
  if (isPage && LOCALIZED_ENTRY_LANGUAGES.includes(language)) {
    request.url = `/${entryHtmlFile(language)}${query === undefined ? '' : `?${query}`}`;
  }
  next();
}

/**
 * Writes the app's `index.html` once more for each language with a path prefix (`fr/index.html`,
 * `es/index.html`, `src/utils/localizedEntryHtml.ts`), which NGINX answers the pages under that prefix with
 * (`nginx.conf`). The dev server localizes `index.html` by the address asked, and the preview server answers
 * with the language's copy, so every server says the same before the app runs.
 */
export function localizedEntryPlugin(): Plugin {
  return {
    name: 'thoughty-localized-entry',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        return context.server ? localizeEntryHtml(html, entryLanguageForPath(context.originalUrl ?? context.path)) : html;
      },
    },
    generateBundle(_options, bundle) {
      const entry = bundle['index.html'];
      if (entry?.type !== 'asset' || typeof entry.source !== 'string') {
        this.error('The build has no index.html to localize');
      }
      for (const language of LOCALIZED_ENTRY_LANGUAGES) {
        this.emitFile({ type: 'asset', fileName: entryHtmlFile(language), source: localizeEntryHtml(entry.source, language) });
      }
    },
    configurePreviewServer(server) {
      server.middlewares.use(servePreviewEntry);
    },
  };
}
