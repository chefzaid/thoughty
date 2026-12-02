import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import DiaryDeleteDialog from './DiaryDeleteDialog';

const service = vi.hoisted(() => ({ diaryDeletion: vi.fn() }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service }));

const en = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const fr = (key: string, params?: Record<string, string | number>) => getTranslation('fr', key, params);

/** Deleting a diary that holds the writer's entries (ADR 0027). */
describe('DiaryDeleteDialog', () => {
  it('asks what becomes of each kind of entry, saying how many each choice touches, starting on the ones that lose nothing', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    service.diaryDeletion.mockResolvedValue({ data: { onlyHere: 4, alsoElsewhere: 2 }, error: null });
    render(<DiaryDeleteDialog diary={{ id: 5, name: 'Plans' }} theme="dark" language="en" onClose={vi.fn()} onConfirm={onConfirm} t={en} />);

    const onlyHere = await screen.findByRole('group', { name: '4 of your entries are only in “Plans”.' });
    const elsewhere = screen.getByRole('group', { name: '2 of your entries in “Plans” are also in other diaries.' });
    expect(screen.getByText('“Plans” will be deleted.')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Move them to your default diary: 4 entries are kept' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Remove them from “Plans” only: 2 entries stay in their other diaries' })).toBeChecked();
    expect(onlyHere).toContainElement(screen.getByRole('radio', { name: 'Delete them: 4 entries go to the recycle bin' }));
    expect(elsewhere).toContainElement(screen.getByRole('radio', { name: 'Delete them everywhere: 2 entries go to the recycle bin' }));

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenLastCalledWith({ onlyHere: 'move', alsoElsewhere: 'keep' });

    await user.click(screen.getByRole('radio', { name: 'Delete them: 4 entries go to the recycle bin' }));
    await user.click(screen.getByRole('radio', { name: 'Delete them everywhere: 2 entries go to the recycle bin' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenLastCalledWith({ onlyHere: 'bin', alsoElsewhere: 'delete' });
  });

  it('shows only the question that applies, in French and the light theme', async () => {
    service.diaryDeletion.mockResolvedValueOnce({ data: { onlyHere: 1, alsoElsewhere: 0 }, error: null });
    render(<DiaryDeleteDialog diary={{ id: 5, name: 'Plans' }} theme="light" language="fr" onClose={vi.fn()} onConfirm={vi.fn()} t={fr} />);

    expect(await screen.findByRole('group', { name: '1 de vos entrées n’est que dans « Plans ».' })).toBeInTheDocument();
    expect(screen.getAllByRole('group')).toHaveLength(1);
    expect(screen.getByRole('radio', { name: 'La déplacer vers votre journal par défaut : 1 entrée est conservée' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'La supprimer : 1 entrée va dans la corbeille' })).not.toBeChecked();
  });

  it('asks nothing for a diary without the writer’s entries, or when the count cannot be read, and sends the safe choices', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    service.diaryDeletion.mockResolvedValueOnce({ data: null, error: 'diaryDeleteFailed' });
    const { unmount } = render(<DiaryDeleteDialog diary={{ id: 5, name: 'Plans' }} theme="light" language="fr" onClose={vi.fn()} onConfirm={onConfirm} t={fr} />);

    expect(screen.getByRole('status')).toHaveTextContent('Décompte de ses entrées…');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(screen.getByText('« Plans » sera supprimé. Ses entrées seront déplacées vers votre journal par défaut.')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(onConfirm).toHaveBeenCalledWith({ onlyHere: 'move', alsoElsewhere: 'keep' });
    unmount();

    service.diaryDeletion.mockResolvedValueOnce({ data: { onlyHere: 0, alsoElsewhere: 0 }, error: null });
    render(<DiaryDeleteDialog diary={{ id: 5, name: 'Plans' }} theme="dark" language="en" onClose={vi.fn()} onConfirm={onConfirm} t={en} />);
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(screen.getByText('“Plans” will be deleted.')).toBeInTheDocument();
    expect(screen.queryByRole('group')).toBeNull();
  });

  it('deletes with the safe choices when Delete is pressed before the count arrives, and cancels with Escape', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    service.diaryDeletion.mockReturnValueOnce(new Promise(() => undefined));
    render(<DiaryDeleteDialog diary={{ id: 5, name: 'Plans' }} theme="dark" language="en" onClose={onClose} onConfirm={onConfirm} t={en} />);

    expect(screen.getByRole('alertdialog')).toHaveAttribute('aria-busy', 'true');
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledWith({ onlyHere: 'move', alsoElsewhere: 'keep' });
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
