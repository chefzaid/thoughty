import type { components } from '../../generated/openapi';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';

export type ImportResult = components['schemas']['ImportResponseDto'];

/**
 * What a file import did, in one message: the entries imported and the duplicates skipped, then, for a Thoughty file
 * naming entries' other diaries (ADR 0027), the links restored and left out and the diaries it created.
 */
export function importSummary(result: ImportResult, t: TranslationFunction, language: Language): string {
  const imported = pluralPhrase(t, 'importSuccess', result.importedCount, language, {
    skipped: pluralPhrase(t, 'importDuplicatesSkipped', result.skippedCount, language),
  });
  const diaries = [
    ...(result.alsoInLinkedCount > 0 ? [pluralPhrase(t, 'importAlsoInLinked', result.alsoInLinkedCount, language)] : []),
    ...(result.alsoInSkippedCount > 0 ? [pluralPhrase(t, 'importAlsoInSkipped', result.alsoInSkippedCount, language)] : []),
    ...(result.createdDiaries.length > 0
      ? [pluralPhrase(t, 'importDiariesCreated', result.createdDiaries.length, language, { names: result.createdDiaries.join(', ') })]
      : []),
  ];
  return diaries.length > 0 ? `${imported}. ${diaries.join(' ')}` : imported;
}
