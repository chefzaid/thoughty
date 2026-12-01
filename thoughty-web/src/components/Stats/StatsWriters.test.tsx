import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import StatsWriters from './StatsWriters';
import { getTranslation } from '../../utils/translations';
import { QuietModeOn } from '../../test/quietMode';

const translator = (language: 'en' | 'fr') => (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);

const writers = [
    { id: 1, username: 'ana', avatarUrl: null, you: true, formerMember: false, entries: 1200, words: 34567 },
    { id: 2, username: 'ben', avatarUrl: null, you: false, formerMember: false, entries: 3, words: 40 },
    { id: 3, username: 'eve', avatarUrl: null, you: false, formerMember: true, entries: 2, words: 12 },
    { id: null, username: null, avatarUrl: null, you: false, formerMember: true, entries: 1, words: 5 },
];

/** A shared diary's writers in Stats (ADR 0026, slice 4). */
describe('StatsWriters', () => {
    it('lists each writer with their entries and words, and says the streak, goals and AI stay the reader’s own', () => {
        render(<StatsWriters writers={writers} diaryName="Family" themeClass="dark" language="en" t={translator('en')} />);

        const card = screen.getByRole('region', { name: 'Writers of Family' });
        expect(card).toHaveTextContent('These stats count every member’s entries of Family that you can read. Your streak, your goals, your personal records and the AI analyses count your own entries only.');
        const rows = within(within(card).getByRole('table')).getAllByRole('row').slice(1);
        expect(rows.map((row) => row.textContent)).toEqual([
            'Aana (you)1,20034,567',
            'Bben340',
            'EWritten by eve, who left the diary212',
            '?Written by a former member, who left the diary15',
        ]);
    });

    it('writes French names and numbers, and leaves the counts out in quiet mode', () => {
        render(<StatsWriters writers={writers} diaryName="Famille" themeClass="light" language="fr" t={translator('fr')} />, { wrapper: QuietModeOn });

        const card = screen.getByRole('region', { name: 'Auteurs de Famille' });
        expect(within(card).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Auteur']);
        expect(within(card).getByRole('rowheader', { name: /ana \(vous\)/ })).toBeInTheDocument();
    });
});
