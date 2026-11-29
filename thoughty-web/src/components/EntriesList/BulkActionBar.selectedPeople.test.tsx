import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { BulkActionBar } from './BulkActionBar';
import { getTranslation } from '../../utils/translations';
import { withFeatureFlags } from '../../test/featureFlags';

vi.mock('../Audience/AudienceDialog', () => ({
    default: ({ onSave, onClose }: { onSave: (audience: { readerIds: number[]; listIds: number[] }) => void; onClose: () => void }) => (
        <div role="dialog" aria-label="audience">
            <button type="button" onClick={() => { onSave({ readerIds: [2], listIds: [] }); onClose(); }}>share with maya</button>
        </div>
    ),
}));

const t = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);

const bar = (onBulkAction = vi.fn()) => (
    <BulkActionBar
        selectedCount={2}
        allTags={[]}
        tagMetadata={{}}
        diaries={[]}
        isDark={false}
        language="en"
        onBulkAction={onBulkAction}
        onClearSelection={vi.fn()}
        t={t}
    />
);

describe('BulkActionBar with selected people', () => {
    it('shares every selected entry with the same people', async () => {
        const user = userEvent.setup();
        const onBulkAction = vi.fn();
        render(bar(onBulkAction));

        await user.click(screen.getByRole('button', { name: t('bulkShareWithSelected') }));
        await user.click(screen.getByRole('button', { name: 'share with maya' }));
        expect(onBulkAction).toHaveBeenCalledWith('visibility', { visibility: 'selected', audience: { readerIds: [2], listIds: [] } });
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('is not offered while public sharing is off', () => {
        render(bar(), { wrapper: withFeatureFlags({ publicSharing: false }) });
        expect(screen.queryByRole('button', { name: t('bulkShareWithSelected') })).not.toBeInTheDocument();
    });
});
