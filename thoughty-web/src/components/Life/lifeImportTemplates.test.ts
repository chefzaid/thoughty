import { describe, expect, it } from 'vitest';

import { parseDelimited } from '../../utils/delimitedText';
import type { Language } from '../../utils/translations';
import { guessLayout, readSheet } from './lifeImportRead';
import { LIFE_IMPORT_TEMPLATE_KEYS, lifeImportTemplateCsv, lifeImportTemplateFilename } from './lifeImportTemplates';

const LANGUAGES: readonly Language[] = ['en', 'fr', 'es'];

describe('lifeImportTemplates', () => {
  it.each(LANGUAGES)('builds CSV templates in %s that the spreadsheet importer guesses and reads back cleanly', (language) => {
    for (const key of LIFE_IMPORT_TEMPLATE_KEYS) {
      const csv = lifeImportTemplateCsv(key, language);
      const rows = parseDelimited(csv, ',');
      const guessed = guessLayout(rows, language);
      expect(guessed.layout).toBe(key === 'mood' ? 'grid' : 'rows');

      const reading = readSheet(rows, guessed.layout, guessed.columns, language, false);
      expect(reading.sources.length).toBeGreaterThan(0);
      expect(reading.cells.length).toBeGreaterThan(0);
      expect(reading.cells.every((cell) => cell.when !== null)).toBe(true);
    }
  });

  it('names each template file clearly', () => {
    expect(LIFE_IMPORT_TEMPLATE_KEYS.map(lifeImportTemplateFilename)).toEqual([
      'thoughty-import-finances.csv',
      'thoughty-import-subscriptions.csv',
      'thoughty-import-health.csv',
      'thoughty-import-mood.csv',
    ]);
  });
});
