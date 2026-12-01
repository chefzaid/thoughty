import { useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Entry } from '../../types';
import type { TimeCapsuleDraft } from '../../utils/timeCapsule';
import { getTranslation } from '../../utils/translations';
import { formatEntryDate } from '../../utils/entryDate';
import { useComposerSeed } from './useComposerSeed';

const t = (key: string) => getTranslation('en', key);

const packingList: Entry = {
    id: 9,
    date: '2024-05-01',
    title: 'Trip to Lyon',
    time_of_day: '07:30',
    mood: 4,
    content: 'Packing\n- [x] Socks ![Bag](attachment:3)\n- [ ] Charger',
    tags: ['travel'],
    visibility: 'public',
    format: 'plain',
};

const markdownNote: Entry = {
    id: 10,
    date: '2024-05-02T00:00:00.000Z',
    index: 2,
    content: 'The **old town** at dusk. Then dinner.\n\n## Later',
    tags: ['travel'],
    visibility: 'public',
    format: 'markdown',
};

interface HarnessProps {
    readonly initialText?: string;
    readonly defaultVisibility?: 'public' | 'private';
    /** Renders a second field in place of the first once the form is filled, as the Markdown editor does. */
    readonly swapFieldOnFill?: boolean;
    readonly language?: string;
    /** The diary template the form holds untouched. */
    readonly diaryTemplateName?: string;
}

function Harness({ initialText = '', defaultVisibility, swapFieldOnFill = false, language, diaryTemplateName }: HarnessProps) {
    const formRef = useRef<HTMLDivElement>(null);
    const [newEntryText, setNewEntryText] = useState(initialText);
    const [title, setTitle] = useState(initialText ? 'Old title' : '');
    const [timeOfDay, setTimeOfDay] = useState('');
    const [mood, setMood] = useState<number | null>(null);
    const [feelings, setFeelings] = useState<string[]>([]);
    const [tags, setTags] = useState<string[]>([]);
    const [timeCapsule, setTimeCapsule] = useState<TimeCapsuleDraft | null>(null);
    const [visibility, setVisibility] = useState<'public' | 'private' | 'selected' | null>('private');
    const [format, setFormat] = useState<'plain' | 'markdown'>('plain');
    const [selectedDate, setSelectedDate] = useState(new Date(2024, 0, 2));
    const [swapped, setSwapped] = useState(false);
    const [files, setFiles] = useState<File[]>([]);
    const { startFromEntry, replyToEntry, writeAbout, shareInto, focusComposer, dialog } = useComposerSeed({
        composer: {
            newEntryText, setNewEntryText: (value) => {
                setNewEntryText(value);
                if (swapFieldOnFill) globalThis.setTimeout(() => setSwapped(true), 0);
            },
            title, setTitle, timeOfDay, setTimeOfDay, mood, setMood, feelings, setFeelings,
            tags, setTags, timeCapsule, setTimeCapsule, setVisibility, setFormat, setSelectedDate, diaryTemplateName,
            onAddFile: (file) => setFiles((added) => [...added, file]),
        },
        defaultVisibility,
        formRef,
        language,
        t,
    });

    return (
        <>
            <div ref={formRef}>
                {swapped
                    ? <textarea key="editor" aria-label="Editor" value={newEntryText} readOnly />
                    : <textarea key="field" aria-label="Writing" value={newEntryText} readOnly />}
            </div>
            <output data-testid="state">{JSON.stringify({ title, timeOfDay, mood, tags, visibility, format, timeCapsule })}</output>
            <output data-testid="date">{formatEntryDate(selectedDate)}</output>
            <output data-testid="files">{files.map((file) => file.name).join(', ')}</output>
            <button type="button" onClick={() => startFromEntry(packingList)}>Start</button>
            <button type="button" onClick={focusComposer}>Focus</button>
            <button type="button" onClick={() => startFromEntry({ ...packingList, sealed_until: '2030-01-01T00:00:00Z' })}>Sealed</button>
            <button type="button" onClick={() => replyToEntry(packingList)}>Reply</button>
            <button type="button" onClick={() => replyToEntry({ ...markdownNote, visibility: 'private' })}>Reply private</button>
            <button type="button" onClick={() => replyToEntry({ ...packingList, sealed_until: '2030-01-01T00:00:00Z' })}>Reply sealed</button>
            <button type="button" onClick={() => writeAbout({ content: 'Rain on the **pier**. Then sun.', format: 'markdown', username: 'maya' })}>
                Write about
            </button>
            <button type="button" onClick={() => shareInto({ title: 'Tide tables', text: 'High tide at 6\nhttps://example.org/tides' })}>Share</button>
            <button type="button" onClick={() => shareInto({ title: '', text: 'At the beach', files: [beachPhoto] })}>Share with photo</button>
            <button type="button" onClick={() => shareInto({ title: '', text: '', files: [beachPhoto] })}>Share photo</button>
            {dialog}
        </>
    );
}

const beachPhoto = new File(['jpeg'], 'beach.jpg', { type: 'image/jpeg' });
const state = () => JSON.parse(screen.getByTestId('state').textContent ?? '{}');

describe('useComposerSeed', () => {
    // The writer's clock a second before midnight: the day the hook writes on is known, whatever the real clock says
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 30, 23, 59, 59) });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('fills an empty form with the text, tags and format, the default visibility, and focuses it', async () => {
        const user = userEvent.setup();
        const scrollIntoView = vi.fn();
        HTMLElement.prototype.scrollIntoView = scrollIntoView;
        const { unmount } = render(<Harness defaultVisibility="private" />);

        await user.click(screen.getByRole('button', { name: 'Start' }));

        const field = screen.getByLabelText('Writing');
        expect(field).toHaveValue('Packing\n- [ ] Socks Bag\n- [ ] Charger');
        expect(field).toHaveFocus();
        expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
        expect(state()).toEqual({ title: '', timeOfDay: '', mood: null, tags: ['travel'], visibility: 'private', format: 'plain', timeCapsule: null });
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        unmount();
        Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
    });

    it('focuses the form with its draft as it is, the caret at the end', async () => {
        const user = userEvent.setup();
        render(<Harness initialText="My own draft" />);

        await user.click(screen.getByRole('button', { name: 'Focus' }));

        const field = screen.getByLabelText<HTMLTextAreaElement>('Writing');
        expect(field).toHaveFocus();
        expect(field).toHaveValue('My own draft');
        expect(field.selectionStart).toBe('My own draft'.length);
        expect(state().title).toBe('Old title');
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    it('asks before replacing a draft, keeps it on Cancel and replaces it on confirm', async () => {
        const user = userEvent.setup();
        render(<Harness initialText="My own draft" defaultVisibility="public" />);

        await user.click(screen.getByRole('button', { name: 'Start' }));
        const dialog = screen.getByRole('alertdialog', { name: 'Replace your draft?' });
        expect(dialog).toHaveAccessibleDescription(/already holds a draft/);
        await user.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(screen.getByLabelText('Writing')).toHaveValue('My own draft');
        expect(state().title).toBe('Old title');

        await user.click(screen.getByRole('button', { name: 'Start' }));
        await user.click(screen.getByRole('button', { name: 'Replace draft' }));
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(screen.getByLabelText('Writing')).toHaveValue('Packing\n- [ ] Socks Bag\n- [ ] Charger');
        expect(screen.getByLabelText('Writing')).toHaveFocus();
        expect(state()).toMatchObject({ title: '', tags: ['travel'], visibility: 'public' });
    });

    it('replaces a diary template the writer has not touched without asking', async () => {
        const user = userEvent.setup();
        render(<Harness initialText="Today I am grateful for:" diaryTemplateName="Gratitude journal" />);

        await user.click(screen.getByRole('button', { name: 'Start' }));
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(screen.getByLabelText('Writing')).toHaveValue('Packing\n- [ ] Socks Bag\n- [ ] Charger');
    });

    it('starts private without a default visibility and does nothing for a sealed time capsule', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        await user.click(screen.getByRole('button', { name: 'Sealed' }));
        expect(screen.getByLabelText('Writing')).toHaveValue('');
        expect(state().tags).toEqual([]);

        await user.click(screen.getByRole('button', { name: 'Start' }));
        expect(state().visibility).toBe('private');
    });

    it('moves focus to the field that replaces the focused one while the editor loads', async () => {
        render(<Harness swapFieldOnFill />);

        act(() => screen.getByRole('button', { name: 'Start' }).click());
        expect(screen.getByLabelText('Writing')).toHaveFocus();
        await act(async () => {
            await new Promise((resolve) => globalThis.setTimeout(resolve, 10));
        });
        expect(screen.getByLabelText('Editor')).toHaveFocus();
    });

    it('writes a reply on today: a quote and a link, no tags, the default visibility, the caret at the end', async () => {
        const user = userEvent.setup();
        render(<Harness defaultVisibility="public" />);

        await user.click(screen.getByRole('button', { name: 'Reply' }));

        const field = screen.getByLabelText<HTMLTextAreaElement>('Writing');
        const reply = '“Packing” — [[2024-05-01#1]]\n\n';
        expect(field).toHaveValue(reply);
        expect(field).toHaveFocus();
        expect(field.selectionStart).toBe(reply.length);
        expect(screen.getByTestId('date')).toHaveTextContent('2026-11-30');
        expect(state()).toEqual({ title: '', timeOfDay: '', mood: null, tags: [], visibility: 'public', format: 'plain', timeCapsule: null });
    });

    it('quotes a Markdown entry as a blockquote, keeps a reply to a private entry private, and quotes in French', async () => {
        const user = userEvent.setup();
        const { unmount } = render(<Harness defaultVisibility="public" />);

        await user.click(screen.getByRole('button', { name: 'Reply private' }));
        expect(screen.getByLabelText('Writing')).toHaveValue('> The old town at dusk.\n\n— [[2024-05-02#2]]\n\n');
        expect(state()).toMatchObject({ visibility: 'private', format: 'markdown', tags: [] });
        unmount();

        render(<Harness language="fr" />);
        await user.click(screen.getByRole('button', { name: 'Reply' }));
        expect(screen.getByLabelText('Writing')).toHaveValue('«\u00A0Packing\u00A0» — [[2024-05-01#1]]\n\n');
    });

    it('asks before a reply replaces a draft, saying what it writes, and never quotes a sealed time capsule', async () => {
        const user = userEvent.setup();
        render(<Harness initialText="My own draft" />);

        await user.click(screen.getByRole('button', { name: 'Reply sealed' }));
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(screen.getByLabelText('Writing')).toHaveValue('My own draft');

        await user.click(screen.getByRole('button', { name: 'Reply' }));
        const dialog = screen.getByRole('alertdialog', { name: 'Replace your draft?' });
        expect(dialog).toHaveAccessibleDescription(/short quote of this entry and a link to it, dated today/);
        await user.click(screen.getByRole('button', { name: 'Replace draft' }));
        expect(screen.getByLabelText('Writing')).toHaveValue('“Packing” — [[2024-05-01#1]]\n\n');
    });

    it('writes about a feed entry on today: a quote and its author, no tags, always private', async () => {
        const user = userEvent.setup();
        render(<Harness defaultVisibility="public" initialText="My own draft" />);

        await user.click(screen.getByRole('button', { name: 'Write about' }));
        const dialog = screen.getByRole('alertdialog', { name: 'Replace your draft?' });
        expect(dialog).toHaveAccessibleDescription(/short quote of it and its author's name, in a private entry dated today/);
        await user.click(screen.getByRole('button', { name: 'Replace draft' }));

        const field = screen.getByLabelText<HTMLTextAreaElement>('Writing');
        expect(field).toHaveValue('> Rain on the pier.\n\n— maya\n\n');
        expect(field).toHaveFocus();
        expect(screen.getByTestId('date')).toHaveTextContent('2026-11-30');
        expect(state()).toEqual({ title: '', timeOfDay: '', mood: null, tags: [], visibility: 'private', format: 'markdown', timeCapsule: null });
    });

    it('fills the form with what was shared to the app on today: its title and text, plain, no tags, always private', async () => {
        const user = userEvent.setup();
        render(<Harness defaultVisibility="public" initialText="My own draft" language="fr" />);

        await user.click(screen.getByRole('button', { name: 'Share' }));
        const dialog = screen.getByRole('alertdialog', { name: 'Replace your draft?' });
        expect(dialog).toHaveAccessibleDescription(/What you shared to Thoughty replaces its text, title, tags, time and mood/);
        await user.click(screen.getByRole('button', { name: 'Replace draft' }));

        const field = screen.getByLabelText<HTMLTextAreaElement>('Writing');
        expect(field).toHaveValue('High tide at 6\nhttps://example.org/tides');
        expect(field).toHaveFocus();
        expect(screen.getByTestId('date')).toHaveTextContent('2026-11-30');
        expect(state()).toEqual({ title: 'Tide tables', timeOfDay: '', mood: null, tags: [], visibility: 'private', format: 'plain', timeCapsule: null });
    });

    it('attaches the files shared with the text, after asking before a draft is replaced', async () => {
        const user = userEvent.setup();
        render(<Harness defaultVisibility="public" initialText="My own draft" />);

        await user.click(screen.getByRole('button', { name: 'Share with photo' }));
        const dialog = screen.getByRole('alertdialog', { name: 'Replace your draft?' });
        expect(dialog).toHaveAccessibleDescription(/and the files you shared are attached to it/);
        await user.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(screen.getByLabelText('Writing')).toHaveValue('My own draft');
        expect(screen.getByTestId('files')).toHaveTextContent('');

        await user.click(screen.getByRole('button', { name: 'Share with photo' }));
        await user.click(screen.getByRole('button', { name: 'Replace draft' }));
        expect(screen.getByLabelText('Writing')).toHaveValue('At the beach');
        expect(screen.getByTestId('files')).toHaveTextContent('beach.jpg');
        expect(state()).toMatchObject({ visibility: 'private', format: 'plain', tags: [] });
    });

    it('adds files shared alone to the draft being written, and starts a private entry with them otherwise', async () => {
        const user = userEvent.setup();
        const { unmount } = render(<Harness defaultVisibility="public" initialText="My own draft" />);

        await user.click(screen.getByRole('button', { name: 'Share photo' }));
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(screen.getByLabelText('Writing')).toHaveValue('My own draft');
        expect(screen.getByLabelText('Writing')).toHaveFocus();
        expect(screen.getByTestId('files')).toHaveTextContent('beach.jpg');
        expect(state()).toMatchObject({ title: 'Old title', visibility: 'private' });
        unmount();

        render(<Harness defaultVisibility="public" />);
        await user.click(screen.getByRole('button', { name: 'Share photo' }));
        expect(screen.getByTestId('files')).toHaveTextContent('beach.jpg');
        expect(screen.getByTestId('date')).toHaveTextContent('2026-11-30');
        expect(state()).toMatchObject({ visibility: 'private', format: 'plain' });
    });
});
