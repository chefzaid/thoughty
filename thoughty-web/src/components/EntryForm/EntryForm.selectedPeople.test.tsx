import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import EntryForm from './EntryForm';
import { getTranslation } from '../../utils/translations';

vi.mock('../Audience/SelectedPeopleButton', () => ({
    default: ({ active, audience, disabled, onChoose }: {
        active: boolean;
        audience: unknown;
        disabled: boolean;
        onChoose: (audience: { readerIds: number[]; listIds: number[] }) => void;
    }) => (
        <button type="button" disabled={disabled} aria-pressed={active} data-audience={JSON.stringify(audience)} onClick={() => onChoose({ readerIds: [2], listIds: [5] })}>
            choose people
        </button>
    ),
}));

const t = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);

const props = {
    newEntryText: '',
    setNewEntryText: vi.fn(),
    selectedDate: new Date('2024-01-15'),
    setSelectedDate: vi.fn(),
    tags: [] as string[],
    setTags: vi.fn(),
    setVisibility: vi.fn(),
    format: 'plain' as const,
    setFormat: vi.fn(),
    allTags: [],
    formError: '',
    onSubmit: vi.fn(),
    t,
};

describe('EntryForm with selected people', () => {
    it('shares the new entry with the people chosen, and the switch makes it private again', async () => {
        const user = userEvent.setup();
        const setAudience = vi.fn();
        const setVisibility = vi.fn();
        const { rerender } = render(<EntryForm {...props} visibility="private" setVisibility={setVisibility} audience={null} setAudience={setAudience} />);

        await user.click(screen.getByRole('button', { name: 'choose people' }));
        expect(setAudience).toHaveBeenCalledWith({ readerIds: [2], listIds: [5] });
        expect(setVisibility).toHaveBeenCalledWith('selected');

        rerender(<EntryForm {...props} visibility="selected" setVisibility={setVisibility} audience={{ readerIds: [2], listIds: [5] }} setAudience={setAudience} />);
        expect(screen.getByRole('button', { name: 'choose people' })).toHaveAttribute('aria-pressed', 'true');
        const toggle = screen.getByTitle(t('selectedTooltip'));
        expect(toggle.className).toContain('border-sky-500');
        await user.click(toggle);
        expect(setVisibility.mock.calls.at(-1)?.[0]('selected')).toBe('private');
    });

    it('offers private and public alone without a place to keep the choice, and nothing while sharing is off for a capsule', () => {
        const { rerender } = render(<EntryForm {...props} visibility="private" />);
        expect(screen.queryByRole('button', { name: 'choose people' })).not.toBeInTheDocument();

        rerender(<EntryForm {...props} visibility="private" setAudience={vi.fn()} timeCapsule={{ opensOn: '2030-01-01', openHour: 9 }} setTimeCapsule={vi.fn()} />);
        expect(screen.getByRole('button', { name: 'choose people' })).toBeDisabled();
    });
});
