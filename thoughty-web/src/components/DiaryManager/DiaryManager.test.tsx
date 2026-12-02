import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { getTranslation } from '../../utils/translations';
import DiaryManager from './DiaryManager';
import { makeDiary } from '../../test/diaryFixture';
import type { Diary } from '../../types';

const mockT = (key: string): string => key;

// Deleting a diary counts its entries first (ADR 0027): none of these is also in another diary
const deletionService = vi.hoisted(() => ({
    diaryDeletion: vi.fn(async () => ({ data: { onlyHere: 2, alsoElsewhere: 0 }, error: null })),
}));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => deletionService }));

const defaultDiaries: Diary[] = [
    makeDiary({ id: 1, name: 'Personal', icon: '📓', color: '#E76F51', isDefault: true, visibility: 'private' }),
    makeDiary({ id: 2, name: 'Work', icon: '💼', color: '#2A9D8F', isDefault: false, visibility: 'public' })
];

describe('DiaryManager', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    const baseProps = {
        diaries: defaultDiaries,
        onCreateDiary: vi.fn().mockResolvedValue({}),
        onUpdateDiary: vi.fn().mockResolvedValue({}),
        onDeleteDiary: vi.fn().mockResolvedValue({}),
        onSetDefault: vi.fn().mockResolvedValue({}),
        onReorderDiaries: vi.fn().mockResolvedValue({}),
        onBack: vi.fn(),
        theme: 'dark' as const,
        t: mockT
    };

    it('renders header and diary list', () => {
        render(<DiaryManager {...baseProps} />);
        expect(screen.getByText('manageDiaries')).toBeInTheDocument();
        expect(screen.getByText('Personal')).toBeInTheDocument();
        expect(screen.getByText('Work')).toBeInTheDocument();
    });

    it('shows default badge', () => {
        render(<DiaryManager {...baseProps} />);
        expect(screen.getByText('defaultDiary')).toBeInTheDocument();
    });

    it('offers no Set as Default or Delete on the default diary the API marks with isDefault', () => {
        render(<DiaryManager {...baseProps} />);
        const defaultCard = screen.getByText('Personal').closest('li') as HTMLElement;
        const otherCard = screen.getByText('Work').closest('li') as HTMLElement;

        expect(defaultCard).toHaveClass('default');
        expect(within(defaultCard).queryByTitle('setAsDefault')).not.toBeInTheDocument();
        expect(within(defaultCard).queryByTitle('delete')).not.toBeInTheDocument();
        expect(within(otherCard).getByTitle('setAsDefault')).toBeInTheDocument();
        expect(within(otherCard).getByTitle('delete')).toBeInTheDocument();
    });

    it('creates new diary', async () => {
        render(<DiaryManager {...baseProps} />);
        fireEvent.change(screen.getByPlaceholderText('diaryName'), { target: { value: 'New Diary' } });
        fireEvent.click(screen.getByText('createDiary'));

        await waitFor(() => {
            expect(baseProps.onCreateDiary).toHaveBeenCalledWith({
                name: 'New Diary',
                icon: '📓',
                color: '#E76F51',
                visibility: 'private',
                goalType: null,
                goalTarget: null,
                defaultTemplateId: null,
                aiMode: 'on',
            });
        });
    });

    it('handles create error', async () => {
        const onCreateDiary = vi.fn().mockRejectedValue(new Error('Create failed'));
        render(<DiaryManager {...baseProps} onCreateDiary={onCreateDiary} />);
        fireEvent.change(screen.getByPlaceholderText('diaryName'), { target: { value: 'New Diary' } });
        fireEvent.click(screen.getByText('createDiary'));

        await waitFor(() => {
            expect(screen.getByText('Create failed')).toBeInTheDocument();
        });
    });

    it.each([
        ['en', 'Diary name is required', 'Failed to create diary', 'Toggle visibility'],
        ['fr', 'Le nom du journal est obligatoire', 'Échec de la création du journal', 'Changer la visibilité'],
    ] as const)('shows its own messages in %s', async (language, nameRequired, createFailed, toggleLabel) => {
        const t = (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);
        const onCreateDiary = vi.fn().mockRejectedValue(new Error('diaryCreateFailed'));
        render(<DiaryManager {...baseProps} onCreateDiary={onCreateDiary} t={t} />);

        expect(screen.getByRole('button', { name: toggleLabel })).toBeInTheDocument();
        fireEvent.click(screen.getByText(t('createDiary')));
        expect(await screen.findByText(nameRequired)).toBeInTheDocument();

        fireEvent.change(screen.getByPlaceholderText(t('diaryName')), { target: { value: 'New Diary' } });
        fireEvent.click(screen.getByText(t('createDiary')));
        expect(await screen.findByText(createFailed)).toBeInTheDocument();
    });

    it.each([
        ['en', 'A diary with this name already exists.'],
        ['fr', 'Un journal portant ce nom existe déjà.'],
    ] as const)('says in %s that the name is taken and keeps the typed name to change', async (language, message) => {
        const t = (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);
        const onCreateDiary = vi.fn().mockRejectedValue(new Error('apiError_DIARY_NAME_TAKEN'));
        render(<DiaryManager {...baseProps} onCreateDiary={onCreateDiary} t={t} />);

        fireEvent.change(screen.getByPlaceholderText(t('diaryName')), { target: { value: 'personal' } });
        fireEvent.click(screen.getByText(t('createDiary')));

        expect(await screen.findByText(message)).toBeInTheDocument();
        expect(screen.getByPlaceholderText(t('diaryName'))).toHaveValue('personal');
    });

    it('sets default diary', async () => {
        render(<DiaryManager {...baseProps} />);
        fireEvent.click(screen.getByTitle('setAsDefault'));

        await waitFor(() => {
            expect(baseProps.onSetDefault).toHaveBeenCalledWith(2);
        });
    });

    it('edits and saves diary', async () => {
        render(<DiaryManager {...baseProps} />);
        const editButtons = screen.getAllByTitle('edit');
        fireEvent.click(editButtons[1]!); // Click edit on second diary (Work)

        const editInputs = screen.getAllByDisplayValue('Work');
        fireEvent.change(editInputs[0]!, { target: { value: 'Work Updated' } });
        fireEvent.click(screen.getByText('save'));

        await waitFor(() => {
            expect(baseProps.onUpdateDiary).toHaveBeenCalledWith(2, expect.objectContaining({
                name: 'Work Updated',
                color: '#2A9D8F'
            }));
        });
    });

    it('cancels edit mode', async () => {
        render(<DiaryManager {...baseProps} />);
        const editButtons = screen.getAllByTitle('edit');
        fireEvent.click(editButtons[0]!);
        fireEvent.click(screen.getByText('cancel'));
        await waitFor(() => {
            expect(screen.queryByText('save')).not.toBeInTheDocument();
        });
    });

    it('asks in a dialog before deleting a non-default diary', async () => {
        const onDeleteDiary = vi.fn().mockResolvedValue({});
        render(<DiaryManager {...baseProps} onDeleteDiary={onDeleteDiary} />);
        fireEvent.click(screen.getByTitle('delete'));

        expect(screen.getByText('deleteDiaryNamed')).toBeInTheDocument();
        await waitFor(() => expect(screen.queryByText('deleteDiaryCounting')).not.toBeInTheDocument());
        expect(onDeleteDiary).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'delete' }));

        await waitFor(() => {
            expect(onDeleteDiary).toHaveBeenCalledWith(2, { onlyHere: 'move', alsoElsewhere: 'keep' });
        });
        expect(screen.queryByText('deleteDiaryNamed')).not.toBeInTheDocument();
    });

    it('keeps the diary when the delete dialog is cancelled', async () => {
        const onDeleteDiary = vi.fn().mockResolvedValue({});
        render(<DiaryManager {...baseProps} onDeleteDiary={onDeleteDiary} />);
        fireEvent.click(screen.getByTitle('delete'));
        await waitFor(() => expect(screen.queryByText('deleteDiaryCounting')).not.toBeInTheDocument());
        fireEvent.click(screen.getByRole('button', { name: 'cancel' }));

        expect(screen.queryByText('deleteDiaryNamed')).not.toBeInTheDocument();
        expect(onDeleteDiary).not.toHaveBeenCalled();
    });

    it('names the diary in the French delete dialog and shows a failed delete', async () => {
        const t = (key: string, params?: Record<string, string | number>) => getTranslation('fr', key, params);
        const onDeleteDiary = vi.fn().mockRejectedValue(new Error(''));
        render(<DiaryManager {...baseProps} theme="light" t={t} onDeleteDiary={onDeleteDiary} />);
        fireEvent.click(screen.getByTitle('Supprimer'));

        expect(screen.getByRole('heading', { name: 'Supprimer le journal' })).toBeInTheDocument();
        expect(screen.getByText('« Work » sera supprimé.')).toBeInTheDocument();
        await waitFor(() => expect(screen.queryByText(getTranslation('fr', 'deleteDiaryCounting'))).not.toBeInTheDocument());
        fireEvent.click(screen.getByRole('radio', { name: 'Les supprimer : 2 entrées vont dans la corbeille' }));
        fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));

        await waitFor(() => {
            expect(screen.getByText(getTranslation('fr', 'diaryDeleteFailed'))).toBeInTheDocument();
        });
        expect(onDeleteDiary).toHaveBeenCalledWith(2, { onlyHere: 'bin', alsoElsewhere: 'keep' });
    });

    it('calls onBack when back button clicked', () => {
        render(<DiaryManager {...baseProps} />);
        fireEvent.click(screen.getByText('journal'));
        expect(baseProps.onBack).toHaveBeenCalled();
    });
});
