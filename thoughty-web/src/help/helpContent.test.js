import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { PUBLIC_VIEW_PATHS, VIEW_PATHS } from '../types/navigation';
import { translations } from '../utils/translations';
import en from './en/index';
import fr from './fr/index';
import { HELP_CATEGORY_IDS } from './types';

// A JavaScript spec, like fileLength.test.js: it reads the screenshot files, and the app's type check leaves out Node's types

const CONTENT = { en, fr };
const SCREENSHOTS = join(import.meta.dirname, '..', '..', 'public', 'help-screenshots');
/** Topics that have their landing text only, until their articles are written (TODO.md › Help centre). */
const TOPICS_WITHOUT_ARTICLES = new Set([
  'search-and-filters', 'highlights-and-memories', 'stats-and-moods', 'ai', 'books-and-memoir', 'import-and-export',
  'sharing-and-social', 'messages', 'privacy-and-account', 'notifications-and-emails', 'moderation', 'troubleshooting',
]);
/** Labels the app shows as they are, in every language, rather than through its translations. */
const LITERAL_LABELS = new Set(['MD', 'EN', 'FR', 'Thoughty']);
/** Screenshots a little over the ideal 120 KB are allowed; past this, the crop or the data needs a look. */
const MAX_SCREENSHOT_BYTES = 200 * 1024;

const screenshotsOf = (article) => article.sections.flatMap((section) => (section.screenshot ? [section.screenshot.id] : []));
const neutralFacts = (article) => ({
  id: article.id,
  category: article.category,
  related: article.related,
  route: article.route,
  screenshots: screenshotsOf(article),
});

/** Every text of an article or topic that the help centre renders with its inline marks. */
function markedTexts(content) {
  return [
    ...content.articles.flatMap((article) => [
      ...article.sections.flatMap((section) => [...(section.paragraphs ?? []), ...(section.steps ?? [])]),
      ...(article.tips ?? []),
      ...(article.limits ?? []),
    ]),
    ...Object.values(content.categories).flatMap((category) => category.intro),
  ];
}

/** Whether `label` is a string of the app in `language`: the whole string, or the start of one before its hint. */
function isAppLabel(label, language) {
  if (LITERAL_LABELS.has(label)) return true;
  return Object.values(translations[language]).some((value) =>
    value === label || [' (', ' - ', ' :', ':'].some((separator) => value.startsWith(label + separator)));
}

describe('help centre content', () => {
  it('has every article in English and French, with the same topic, links, page and screenshots', () => {
    expect(fr.articles.map(neutralFacts)).toEqual(en.articles.map(neutralFacts));
    expect(Object.keys(fr.categories).sort()).toEqual(Object.keys(en.categories).sort());
  });

  it('gives every article a unique id and every topic its text in both languages', () => {
    const ids = en.articles.map((article) => article.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const content of Object.values(CONTENT)) {
      expect(Object.keys(content.categories).sort()).toEqual([...HELP_CATEGORY_IDS].sort());
      for (const category of Object.values(content.categories)) {
        expect(category.title && category.summary && category.intro.length).toBeTruthy();
      }
    }
  });

  it('has a screenshot file in each language for every screenshot an article shows', () => {
    for (const [language, content] of Object.entries(CONTENT)) {
      for (const id of content.articles.flatMap(screenshotsOf)) {
        const file = join(SCREENSHOTS, language, `${id}.webp`);
        expect(existsSync(file), `${language}/${id}.webp (run npm run help:screenshots)`).toBe(true);
        expect(statSync(file).size, `${language}/${id}.webp size`).toBeLessThan(MAX_SCREENSHOT_BYTES);
      }
    }
  });

  it('links only to articles that exist, never to the article itself', () => {
    const ids = new Set(en.articles.map((article) => article.id));
    for (const article of en.articles) {
      expect(article.related.filter((id) => !ids.has(id) || id === article.id), article.id).toEqual([]);
      expect(article.related.length, article.id).toBeGreaterThan(0);
    }
  });

  it('has an article in every topic but those still waiting for theirs', () => {
    for (const category of HELP_CATEGORY_IDS) {
      const count = en.articles.filter((article) => article.category === category).length;
      // A topic that gets its first article leaves the waiting list (and its TODO item is done)
      expect(count > 0, category).toBe(!TOPICS_WITHOUT_ARTICLES.has(category));
    }
  });

  it('opens only pages the app has', () => {
    const paths = new Set([...Object.values(VIEW_PATHS), ...Object.values(PUBLIC_VIEW_PATHS)]);
    for (const article of en.articles.filter((candidate) => candidate.route)) {
      const { pathname } = new URL(article.route, 'https://thoughty.invalid');
      expect(paths.has(pathname), `${article.id}: ${article.route}`).toBe(true);
    }
  });

  it('names the app’s buttons and fields exactly as the app shows them in each language', () => {
    for (const [language, content] of Object.entries(CONTENT)) {
      const labels = markedTexts(content)
        .map((text) => text.replaceAll(/`[^`]+`/g, ''))
        .flatMap((text) => [...text.matchAll(/\*\*([^*]+)\*\*/g)].flatMap((match) => match[1].split(' › ')));
      expect(labels.filter((label) => !isAppLabel(label, language)), language).toEqual([]);
    }
  });
});
