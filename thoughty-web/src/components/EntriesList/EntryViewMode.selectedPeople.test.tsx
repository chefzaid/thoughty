import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import EntryViewMode from './EntryViewMode';
import { createEntryViewModeProps, mockEntries } from './EntriesList.test-utils';
import { getTranslation } from '../../utils/translations';
import { withFeatureFlags } from '../../test/featureFlags';
import type { Entry } from '../../types';

vi.mock('../Audience/EntryAudienceDialog', () => ({
    default: ({ entry, onClose }: { entry: Entry; onClose: () => void }) => (
        <div role="dialog" aria-label={`audience of ${entry.id} (${entry.visibility})`}>
            <button type="button" onClick={onClose}>close audience</button>
        </div>
    ),
}));

const t = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);

function renderCard(entry: Entry, flags = {}) {
    const props = createEntryViewModeProps({ entry, t });
    render(<EntryViewMode {...props} />, { wrapper: withFeatureFlags(flags) });
    return props;
}

describe('EntryViewMode with selected people', () => {
    it('opens who an entry shared with selected people is shared with from its visibility button', async () => {
        const user = userEvent.setup();
        const props = renderCard({ ...mockEntries[0], visibility: 'selected' });

        const button = screen.getByTitle(t('selectedTooltip'));
        expect(button.className).toContain('text-sky');
        await user.click(button);
        expect(props.onToggleVisibility).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog', { name: `audience of ${mockEntries[0].id} (selected)` })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'close audience' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('shares a private entry with selected people from More actions, and not a locked one or while sharing is off', async () => {
        const user = userEvent.setup();
        const { unmount } = render(
            <EntryViewMode {...createEntryViewModeProps({ entry: mockEntries[0], t })} />,
        );
        await user.click(screen.getByRole('button', { name: 'More actions' }));
        await user.click(screen.getByRole('menuitem', { name: t('shareWithSelected') }));
        expect(screen.getByRole('dialog', { name: `audience of ${mockEntries[0].id} (${mockEntries[0].visibility})` })).toBeInTheDocument();
        unmount();

        const locked = render(<EntryViewMode {...createEntryViewModeProps({ entry: { ...mockEntries[0], is_locked: true }, t })} />);
        await user.click(screen.getByRole('button', { name: 'More actions' }));
        expect(screen.queryByRole('menuitem', { name: t('shareWithSelected') })).not.toBeInTheDocument();
        locked.unmount();

        renderCard(mockEntries[0], { publicSharing: false });
        await user.click(screen.getByRole('button', { name: 'More actions' }));
        expect(screen.queryByRole('menuitem', { name: t('shareWithSelected') })).not.toBeInTheDocument();
    });
});
