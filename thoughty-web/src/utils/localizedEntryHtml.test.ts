import { describe, expect, it } from 'vitest';

import indexHtml from '../../index.html?raw';
import nginxConfig from '../../nginx.conf?raw';
import {
  ENTRY_DESCRIPTIONS,
  entryHtmlFile,
  entryLanguageForPath,
  LOCALIZED_ENTRY_LANGUAGES,
  localizeEntryHtml,
} from './localizedEntryHtml';
import { PAGE_LANGUAGES } from '../types/navigation';
import { landingTranslations } from './translations.landing';

const description = (html: string) => /<meta name="description" content="([^"]*)"/.exec(html)?.[1];

describe('the app’s index.html in each language', () => {
  it('has a copy for every language with a path prefix, under that prefix', () => {
    expect(LOCALIZED_ENTRY_LANGUAGES).toEqual(['fr', 'es']);
    expect(entryHtmlFile('es')).toBe('es/index.html');
  });

  it('says its language and the presentation page’s headline before the app runs', () => {
    const spanish = localizeEntryHtml(indexHtml, 'es');
    expect(spanish).toContain('<html lang="es">');
    expect(description(spanish)).toBe('Un diario privado que se convierte en la historia de tu vida.');
    const french = localizeEntryHtml(indexHtml, 'fr');
    expect(french).toContain('<html lang="fr">');
    expect(description(french)).toBe('Un journal privé qui devient l’histoire de votre vie.');
    // The rest of the page is the same: the app, its icons and its manifest
    expect(spanish.replace(/<html lang="es">/, '').replace(description(spanish) ?? '', '')).toBe(
      indexHtml.replace(/<html lang="en">/, '').replace(description(indexHtml) ?? '', ''),
    );
  });

  it('describes the app with the presentation page’s headline, in English as index.html says it', () => {
    for (const language of PAGE_LANGUAGES) {
      const words = landingTranslations[language];
      expect(ENTRY_DESCRIPTIONS[language]).toBe(`${words.landingHeroTitle} ${words.landingHeroTitleAccent}`);
    }
    expect(description(indexHtml)).toBe(ENTRY_DESCRIPTIONS.en);
  });

  it('keeps English as index.html says it, and escapes what it writes in the attribute', () => {
    expect(localizeEntryHtml(indexHtml, 'en')).toBe(indexHtml);
    expect(localizeEntryHtml('<html lang="en"><meta name="description" content="x">', 'fr')).toBe(
      '<html lang="fr"><meta name="description" content="Un journal privé qui devient l’histoire de votre vie." />',
    );
  });

  it('answers a path with the language of its prefix, else English', () => {
    expect(entryLanguageForPath('/es/')).toBe('es');
    expect(entryLanguageForPath('/es/about')).toBe('es');
    expect(entryLanguageForPath('/fr/help/writing')).toBe('fr');
    expect(entryLanguageForPath('/es')).toBe('es');
    expect(entryLanguageForPath('/')).toBe('en');
    expect(entryLanguageForPath('/essays')).toBe('en');
    expect(entryLanguageForPath('/journal')).toBe('en');
  });

  it('is what NGINX answers the pages under each prefix with, with the headers of index.html', () => {
    const languages = LOCALIZED_ENTRY_LANGUAGES.join('|');
    const block = (opening: string) => {
      const start = nginxConfig.indexOf(opening);
      expect(start).toBeGreaterThanOrEqual(0);
      return nginxConfig.slice(start + opening.length, nginxConfig.indexOf('}', start));
    };
    const page = block(`location ~ ^/(${languages})/index\\.html$ {`);
    expect(page).toContain('add_header Cache-Control "no-cache";');
    expect(page).toContain('include /etc/nginx/snippets/security-headers.conf;');
    expect(block(`location ~ ^/(${languages})(/|$) {`).trim()).toBe('try_files $uri /$1/index.html;');
    // The index.html block comes first, so NGINX picks it for the page itself
    expect(nginxConfig.indexOf(`location ~ ^/(${languages})/index`)).toBeLessThan(
      nginxConfig.indexOf(`location ~ ^/(${languages})(/|$) {`),
    );
  });
});
