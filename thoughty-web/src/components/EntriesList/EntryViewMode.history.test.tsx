import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EntryViewMode from './EntryViewMode';
import { createEntryViewModeProps, mockRevisions } from './EntriesList.test-utils';
import { getTranslation } from '../../utils/translations';

describe('EntryViewMode history', () => {
    it.each([
        ['en', 'More actions', 'View history', /^Jan 14, 2024, \d{1,2}:\d{2}\s[AP]M$/],
        ['fr', "Plus d'actions", "Voir l'historique", /^14 janv\. 2024, \d{2}:\d{2}$/],
    ] as const)('dates each revision in the app language (%s), not the browser’s', async (language, more, history, savedAt) => {
        const user = userEvent.setup();
        render(<EntryViewMode {...createEntryViewModeProps({
            config: { theme: 'dark', language },
            t: (key, params) => getTranslation(language, key, params),
            onFetchHistory: vi.fn().mockResolvedValue(mockRevisions),
        })} />);

        await user.click(screen.getByLabelText(more));
        await user.click(screen.getByTitle(history));

        expect(await screen.findByText(savedAt)).toBeInTheDocument();
    });
});
