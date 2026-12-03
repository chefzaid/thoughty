import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listFiles, listStylesheets, withoutComments } from './test/stylesheets';

/**
 * Capitalizing each word is English title case: French and Spanish write labels in sentence case
 * ("Visibilidad predeterminada", never "Visibilidad Predeterminada"). The strings carry their own case
 * in each language, so no stylesheet capitalizes words (`text-transform: capitalize`, or Tailwind's
 * `capitalize`), whatever text it styles.
 */
const SRC = import.meta.dirname;

function capitalizingStylesheets(sheets) {
  return sheets.filter(({ text }) => /text-transform\s*:\s*capitalize\b/i.test(withoutComments(text))).map(({ name }) => name);
}

function capitalizingComponents(files) {
  return files.filter(({ text }) => /className=[^>]*\bcapitalize\b/.test(text)).map(({ name }) => name);
}

const read = (file) => ({ name: relative(SRC, file), text: readFileSync(file, 'utf8') });

describe('letter case', () => {
  it('finds a stylesheet or a component that capitalizes words, but not one that says so in a comment', () => {
    expect(capitalizingStylesheets([
      { name: 'a.css', text: '.label { text-transform: capitalize; }' },
      { name: 'b.css', text: '/* text-transform: capitalize */ .label { text-transform: uppercase; }' },
      { name: 'c.css', text: '.label{text-transform:Capitalize}' },
    ])).toEqual(['a.css', 'c.css']);
    expect(capitalizingComponents([
      { name: 'A.tsx', text: '<span className="text-xs capitalize">{t(key)}</span>' },
      { name: 'B.tsx', text: '<span className="text-xs">{capitalize(word)}</span>' },
    ])).toEqual(['A.tsx']);
  });

  it('leaves the case of every string to the string', () => {
    expect(capitalizingStylesheets(listStylesheets(SRC).map(read))).toEqual([]);
    expect(capitalizingComponents(listFiles(SRC, ['.tsx']).filter((file) => !file.endsWith('.test.tsx')).map(read))).toEqual([]);
  });
});
