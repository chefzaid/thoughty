import { describe, expect, it } from 'vitest';
import { getTranslation } from '../../utils/translations';
import { importSummary } from './importSummary';

const base = { success: true, importedCount: 3, skippedCount: 1, totalProcessed: 4, alsoInLinkedCount: 0, alsoInSkippedCount: 0, createdDiaries: [] };

describe('importSummary', () => {
    it('adds the files a Markdown archive attached again and left out, in each language', () => {
        const en = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
        const fr = (key: string, params?: Record<string, string | number>) => getTranslation('fr', key, params);
        const archive = { ...base, attachedCount: 5, attachmentsSkippedCount: 1 };

        expect(importSummary(archive, en, 'en')).toBe(
            'Successfully imported 3 entries (1 duplicate skipped). 5 files attached again. 1 file was left out: a type Thoughty does not keep, over the size limit for its type, or a video that is not one.',
        );
        expect(importSummary({ ...archive, attachedCount: 1, attachmentsSkippedCount: 0 }, fr, 'fr')).toContain('1 fichier joint de nouveau.');
        expect(importSummary({ ...archive, attachedCount: 0, attachmentsSkippedCount: 0 }, en, 'en')).toBe('Successfully imported 3 entries (1 duplicate skipped)');
        expect(importSummary(base, en, 'en')).toBe('Successfully imported 3 entries (1 duplicate skipped)');
    });
});
