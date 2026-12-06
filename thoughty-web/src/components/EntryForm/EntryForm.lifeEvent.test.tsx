import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EntryForm from './EntryForm';
import { getEntryTemplates } from '../../utils/entryTemplates';
import { getTranslation } from '../../utils/translations';

vi.mock('../Life/useLife', () => ({
    useLifeAreas: () => ({ data: { areas: [{ id: 3, name: 'Work', icon: '💼', archived: false }, { id: 4, name: 'Old job', icon: null, archived: true }] } }),
}));

const defaultProps = {
    newEntryText: '',
    setNewEntryText: vi.fn(),
    selectedDate: new Date('2024-01-15'),
    setSelectedDate: vi.fn(),
    tags: [] as string[],
    setTags: vi.fn(),
    visibility: 'private' as const,
    setVisibility: vi.fn(),
    format: 'plain' as const,
    setFormat: vi.fn(),
    allTags: ['work'],
    formError: '',
    onSubmit: vi.fn((event: { preventDefault: () => void }) => event.preventDefault()),
    theme: 'dark' as const,
    entryTemplates: getEntryTemplates(),
    t: (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params),
};

describe('EntryForm life events', () => {
    it('sets the life event an Achievement or a Misfortune becomes, and drops it with another template', async () => {
        const setLifeEvent = vi.fn();
        const user = userEvent.setup();
        render(<EntryForm {...defaultProps} lifeEvent={null} setLifeEvent={setLifeEvent} />);

        await user.selectOptions(screen.getByLabelText('Entry template'), 'builtin-achievement');
        expect(setLifeEvent).toHaveBeenLastCalledWith({ impact: 1, areaId: null });
        await user.selectOptions(screen.getByLabelText('Entry template'), 'builtin-misfortune');
        expect(setLifeEvent).toHaveBeenLastCalledWith({ impact: -1, areaId: null });
        await user.selectOptions(screen.getByLabelText('Entry template'), 'builtin-gratitude');
        expect(setLifeEvent).toHaveBeenLastCalledWith(null);
    });

    it('shows the mark to change, its area or how it weighed, or to leave off', async () => {
        const setLifeEvent = vi.fn();
        const user = userEvent.setup();
        render(<EntryForm {...defaultProps} lifeEvent={{ impact: 1, areaId: null }} setLifeEvent={setLifeEvent} />);

        const field = screen.getByRole('group', { name: 'Life event' });
        expect(field).toHaveAccessibleDescription(/^Saving marks this entry as a life event on your life timeline/);
        expect(screen.getByLabelText('How it weighed')).toHaveDisplayValue('Good');
        await user.selectOptions(screen.getByLabelText('How it weighed'), 'Very good');
        expect(setLifeEvent).toHaveBeenLastCalledWith({ impact: 2, areaId: null });
        expect(screen.queryByRole('option', { name: 'Old job' })).not.toBeInTheDocument();
        await user.selectOptions(screen.getByLabelText('Area'), '💼 Work');
        expect(setLifeEvent).toHaveBeenLastCalledWith({ impact: 1, areaId: 3 });
        await user.click(screen.getByRole('button', { name: 'Don’t mark it' }));
        expect(setLifeEvent).toHaveBeenLastCalledWith(null);
    });

    it('offers no mark with Life tracking off, nor on an entry sealed as a time capsule', () => {
        const { rerender } = render(<EntryForm {...defaultProps} lifeEvent={{ impact: 1, areaId: null }} />);
        expect(screen.queryByRole('group', { name: 'Life event' })).not.toBeInTheDocument();

        rerender(
            <EntryForm
                {...defaultProps}
                lifeEvent={{ impact: 1, areaId: null }}
                setLifeEvent={vi.fn()}
                timeCapsule={{ opensOn: '2030-01-01', openHour: 9 }}
                setTimeCapsule={vi.fn()}
            />,
        );
        expect(screen.queryByRole('group', { name: 'Life event' })).not.toBeInTheDocument();
    });
});
