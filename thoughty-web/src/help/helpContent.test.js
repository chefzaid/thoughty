import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { PUBLIC_VIEW_PATHS, VIEW_PATHS } from '../types/navigation';
import { translations } from '../utils/translations';
import en from './en/index';
import es from './es/index';
import fr from './fr/index';
import { articleText } from './search';
import { HELP_CATEGORY_IDS } from './types';

// A JavaScript spec, like fileLength.test.js: it reads the screenshot files, and the app's type check leaves out Node's types

const CONTENT = { en, fr, es };
const SCREENSHOTS = join(import.meta.dirname, '..', '..', 'public', 'help-screenshots');
/**
 * The API's error messages a writer meets most (`apiError_<CODE>` in src/utils/translations.apiErrors.ts), each of
 * which an article quotes exactly, so pasting the message into the search finds what to do about it.
 */
const SEARCHABLE_ERRORS = [
  'VALIDATION_FAILED', 'UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'CONFLICT', 'PAYLOAD_TOO_LARGE', 'RATE_LIMITED',
  'SERVICE_UNAVAILABLE', 'BAD_GATEWAY', 'INTERNAL_ERROR', 'FEATURE_DISABLED',
  'AUTH_INVALID_CREDENTIALS', 'AUTH_ACCOUNT_DELETED', 'AUTH_GOOGLE_NOT_CONFIGURED', 'AUTH_GOOGLE_EMAIL_UNVERIFIED',
  'AUTH_KEYCLOAK_IDENTITY_INCOMPLETE', 'AUTH_REFRESH_TOKEN_INVALID', 'AUTH_REFRESH_TOKEN_EXPIRED', 'AUTH_PASSWORD_NOT_SET',
  'AUTH_INVALID_RESET_TOKEN', 'AUTH_INVALID_VERIFICATION_TOKEN', 'AUTH_INVALID_SIGN_UP_TOKEN', 'AUTH_EMAIL_UNDELIVERABLE',
  'EMAIL_DELIVERY_NOT_CONFIGURED', 'AUTH_INVALID_2FA_CODE', 'AUTH_2FA_CHALLENGE_USED', 'AUTH_2FA_INVALID_CHALLENGE',
  'CONTENT_LOCKED', 'CONTENT_LOCKED_PRIVATE', 'CONTENT_PIN_NOT_SET', 'COMPOSER_DRAFT_CONFLICT',
  'ATTACHMENT_TOO_LARGE', 'ATTACHMENT_TYPE_NOT_ALLOWED',
  'DIARY_AI_OFF', 'DIARY_AI_CONSENT_REQUIRED', 'DIARY_AI_LOCAL', 'AI_KEY_NOT_CONFIGURED', 'AI_KEY_REJECTED',
  'AI_PROVIDER_FAILED', 'AI_CONTENT_REQUIRED', 'AI_TAGGED_ENTRIES_REQUIRED', 'AI_ACCESS_DISABLED',
  'IMPORT_CONTENT_REQUIRED', 'IMPORT_FILE_TOO_LARGE', 'IMPORT_TOO_MANY_ENTRIES', 'APP_IMPORT_IN_PROGRESS',
  'IMPORT_CSV_NOT_THOUGHTY', 'IMPORT_CSV_INVALID', 'IMPORT_ARCHIVE_INVALID', 'IMPORT_ARCHIVE_NOT_THOUGHTY', 'IMPORT_ARCHIVE_UNSAFE',
  'IMPORT_ARCHIVE_TOO_LARGE',
  'SHARING_RESTRICTED', 'EMAIL_UNSUBSCRIBE_INVALID', 'CONTACT_NOT_CONFIGURED', 'CONTACT_NOT_SENT',
  'MAINTENANCE_READ_ONLY',
];
/** Labels the app shows as they are, in every language, rather than through its translations. */
const LITERAL_LABELS = new Set(['MD', 'EN', 'FR', 'ES', 'Thoughty']);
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

/** The labels the app shows in each language: every text whole, and every text up to one of these separators. */
const LABEL_SEPARATORS = [' (', ' - ', ' :', ':'];
const appLabels = new Map();

function labelsOf(language) {
  let labels = appLabels.get(language);
  if (labels) return labels;
  labels = new Set(LITERAL_LABELS);
  for (const value of Object.values(translations[language])) {
    labels.add(value);
    for (const separator of LABEL_SEPARATORS) {
      for (let at = value.indexOf(separator); at > 0; at = value.indexOf(separator, at + 1)) labels.add(value.slice(0, at));
    }
  }
  appLabels.set(language, labels);
  return labels;
}

/** Whether the app shows a label: as a whole text, or as the start of one followed by a separator (`Save:`, `Save (2)`). */
function isAppLabel(label, language) {
  return labelsOf(language).has(label);
}

describe('help centre content', () => {
  it.each([['French', fr], ['Spanish', es]])('has every article in English and %s, with the same topic, links, page and screenshots', (_name, content) => {
    expect(content.articles.map(neutralFacts)).toEqual(en.articles.map(neutralFacts));
    expect(Object.keys(content.categories).sort()).toEqual(Object.keys(en.categories).sort());
  });

  it.each([['French', fr], ['Spanish', es]])('links each section to the same Privacy Policy sections in English and %s', (_name, content) => {
    const policySections = (article) => article.sections.map((section) => (section.policyLinks ?? []).map((link) => link.section));
    expect(content.articles.map(policySections)).toEqual(en.articles.map(policySections));
  });

  it('gives every article a unique id and every topic its text in every language', () => {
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

  it('has an article in every topic', () => {
    const empty = HELP_CATEGORY_IDS.filter((category) => !en.articles.some((article) => article.category === category));
    expect(empty).toEqual([]);
  });

  it('quotes the common error messages word for word, so searching for one finds its article', () => {
    for (const [language, content] of Object.entries(CONTENT)) {
      const texts = content.articles.map(articleText);
      const missing = SEARCHABLE_ERRORS.filter((code) => !texts.some((text) => text.includes(translations[language][`apiError_${code}`])));
      expect(missing, language).toEqual([]);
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
