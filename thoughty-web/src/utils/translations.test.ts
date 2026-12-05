import { describe, expect, it } from 'vitest';
import { LANGUAGES, translations, type Language } from './translations';

type Table = Record<Language, Record<string, string>>;

// Every feature file beside translations.ts, found by name so a new file is checked too.
const modules = import.meta.glob<Record<string, unknown>>(['./translations.*.ts', '!./translations.test.ts'], {
  eager: true,
});

const tables = Object.entries(modules).flatMap(([file, exports]) =>
  Object.entries(exports)
    .filter(([name]) => name.endsWith('Translations'))
    .map(([name, table]) => ({ file, name, table: table as Table })),
);

describe('translations', () => {
  it('finds one table in every feature file', () => {
    expect(tables.length).toBeGreaterThan(0);
    expect(new Set(tables.map(({ file }) => file)).size).toBe(Object.keys(modules).length);
  });

  it('keeps the feature files to data, which SonarQube leaves out of its analysis (sonar-project.properties)', () => {
    const functions = Object.entries(modules).flatMap(([file, exports]) =>
      Object.entries(exports).filter(([, value]) => typeof value === 'function').map(([name]) => `${file} ${name}`),
    );
    expect(functions).toEqual([]);
  });

  it('has a table for every interface language and no other in each file', () => {
    for (const { name, table } of tables) {
      expect([name, Object.keys(table).sort()]).toEqual([name, [...LANGUAGES].sort()]);
    }
  });

  it.each(tables.map(({ name, table }) => [name, table] as const))(
    '%s has the same keys in English, French and Spanish, each with text',
    (_name, table) => {
      for (const language of LANGUAGES) {
        expect([language, Object.keys(table[language]).sort()]).toEqual([language, Object.keys(table.en).sort()]);
        for (const value of Object.values(table[language])) {
          expect(typeof value).toBe('string');
          expect(value.trim()).not.toBe('');
        }
      }
    },
  );

  it.each(tables.map(({ name, table }) => [name, table] as const))(
    '%s keeps every placeholder of the English text in each language',
    (_name, table) => {
      // A singular may leave its count unsaid ("Select the loaded entry"); every other placeholder stays
      const placeholders = (key: string, text: string) =>
        [...new Set(text.match(/\{\w+\}/g) ?? [])].filter((name) => !(key.endsWith('_one') && name === '{count}')).sort();
      for (const language of LANGUAGES) {
        const missing = Object.entries(table.en)
          .filter(([key, text]) => placeholders(key, table[language][key] ?? '').join() !== placeholders(key, text).join())
          .map(([key]) => key);
        expect([language, missing]).toEqual([language, []]);
      }
    },
  );

  it('defines each key in only one feature file', () => {
    const owners = new Map<string, string[]>();
    for (const { name, table } of tables) {
      for (const key of Object.keys(table.en)) owners.set(key, [...(owners.get(key) ?? []), name]);
    }
    const shared = [...owners].filter(([, names]) => names.length > 1);
    expect(shared).toEqual([]);
  });

  it('merges every feature table, and nothing else, in every language', () => {
    expect(Object.keys(translations).sort()).toEqual([...LANGUAGES].sort());
    for (const language of LANGUAGES) {
      const merged = Object.assign({}, ...tables.map(({ table }) => table[language]));
      expect(translations[language]).toEqual(merged);
      expect(Object.keys(translations[language]).sort()).toEqual(Object.keys(translations.en).sort());
    }
  });
});
