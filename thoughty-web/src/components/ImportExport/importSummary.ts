import type { components } from '../../generated/openapi';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';

export type ImportResult = components['schemas']['ImportResponseDto'] | components['schemas']['ArchiveImportResponseDto'];

/**
 * What a file import did, in one message: the entries imported and the duplicates skipped, then, for a Thoughty file
 * naming entries' other diaries (ADR 0027), the links restored and left out and the diaries it created, and, for a
 * Markdown archive, the files attached again and those left out.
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
  const files = 'attachedCount' in result
    ? [
        ...(result.attachedCount > 0 ? [pluralPhrase(t, 'importFilesAttached', result.attachedCount, language)] : []),
        ...(result.attachmentsSkippedCount > 0 ? [pluralPhrase(t, 'importFilesSkipped', result.attachmentsSkippedCount, language)] : []),
      ]
    : [];
  const details = [...diaries, ...files];
  return details.length > 0 ? `${imported}. ${details.join(' ')}` : imported;
}
