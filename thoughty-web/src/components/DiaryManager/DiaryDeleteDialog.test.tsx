import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import DiaryDeleteDialog from './DiaryDeleteDialog';

const service = vi.hoisted(() => ({ diaryDeletion: vi.fn() }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service }));

const en = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const fr = (key: string, params?: Record<string, string | number>) => getTranslation('fr', key, params);

/** Deleting a diary whose entries are also in other diaries (ADR 0027). */
describe('DiaryDeleteDialog', () => {
  it('asks what becomes of the entries also elsewhere, saying how many each choice touches', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    service.diaryDeletion.mockResolvedValue({ data: { onlyHere: 4, alsoElsewhere: 2 }, error: null });
    render(<DiaryDeleteDialog diary={{ id: 5, name: 'Plans' }} theme="dark" language="en" onClose={vi.fn()} onConfirm={onConfirm} t={en} />);

    expect(await screen.findByText('2 of your entries in “Plans” are also in other diaries.')).toBeInTheDocument();
    expect(screen.getByText('“Plans” will be deleted.')).toBeInTheDocument();
    expect(screen.getByText('4 entries only in it move to your default diary.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose what happens to the entries also in other diaries.');
    expect(onConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole('radio', { name: 'Remove them from “Plans” only: 2 entries stay in their other diaries' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenLastCalledWith('keep');
    await user.click(screen.getByRole('radio', { name: 'Delete them everywhere: 2 entries go to the recycle bin' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenLastCalledWith('delete');
  });

  it('asks nothing more when every entry is only here, or when the count cannot be read, in French too', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    service.diaryDeletion.mockResolvedValueOnce({ data: null, error: 'diaryDeleteFailed' });
    render(<DiaryDeleteDialog diary={{ id: 5, name: 'Plans' }} theme="light" language="fr" onClose={vi.fn()} onConfirm={onConfirm} t={fr} />);

    expect(screen.getByRole('status')).toHaveTextContent('Décompte de ses entrées…');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(screen.getByText('« Plans » sera supprimé. Ses entrées seront déplacées vers votre journal par défaut.')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(onConfirm).toHaveBeenCalledWith(undefined);
  });

  it('waits for the count when Delete is pressed before it arrives, and cancels with Escape', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    let answer: (value: unknown) => void = () => undefined;
    service.diaryDeletion.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    render(<DiaryDeleteDialog diary={{ id: 5, name: 'Plans' }} theme="dark" language="en" onClose={onClose} onConfirm={onConfirm} t={en} />);

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).not.toHaveBeenCalled();
    answer({ data: { onlyHere: 1, alsoElsewhere: 1 }, error: null });
    // Some entries are elsewhere too: it asks instead of deleting
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose what happens to the entries also in other diaries.');
    expect(onConfirm).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
