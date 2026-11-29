import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ReaderListsSetting from './ReaderListsSetting';
import { createAudienceServices, en, fr, readerList, withQueryClient } from './Audience.test-helpers';

const services = vi.hoisted(() => ({ current: {} as ReturnType<typeof createAudienceServices> }));

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services.current,
}));

describe('ReaderListsSetting', () => {
  beforeEach(() => {
    services.current = createAudienceServices();
  });

  it('lists the lists with their members and the entries using them, and makes a new one', async () => {
    const user = userEvent.setup();
    services.current.createReaderList.mockResolvedValue({ data: readerList(6, 'Friends', [2]), error: null });
    render(withQueryClient(<ReaderListsSetting isDark={false} language="en" t={en} />));

    const lists = await screen.findByRole('list', { name: en('readerLists') });
    expect(within(lists).getByText('Family')).toBeInTheDocument();
    expect(within(lists).getByText('writer2, writer3')).toBeInTheDocument();
    expect(within(lists).getByText('Used by 2 entries')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: en('readerListNew') }));
    await user.click(screen.getByRole('button', { name: en('readerListCreate') }));
    expect(screen.getByRole('alert')).toHaveTextContent(en('readerListNameRequired'));
    await user.type(screen.getByLabelText(en('readerListName')), '  Friends ');
    await user.click(screen.getByRole('checkbox', { name: 'maya' }));
    await user.click(screen.getByRole('button', { name: en('readerListCreate') }));
    expect(services.current.createReaderList).toHaveBeenCalledWith({ name: 'Friends', memberIds: [2] });
    await waitFor(() => expect(screen.queryByLabelText(en('readerListName'))).not.toBeInTheDocument());
    expect(services.current.fetchReaderLists).toHaveBeenCalledTimes(2);
  });

  it('renames a list and changes its members, saying why it could not', async () => {
    const user = userEvent.setup();
    services.current.updateReaderList
      .mockResolvedValueOnce({ data: null, error: 'apiError_READER_LIST_NAME_TAKEN' })
      .mockResolvedValue({ data: readerList(5, 'Close family', [3]), error: null });
    render(withQueryClient(<ReaderListsSetting isDark language="fr" t={fr} />));

    await user.click(await screen.findByRole('button', { name: fr('readerListEdit', { name: 'Family' }) }));
    const name = screen.getByLabelText(fr('readerListName'));
    expect(name).toHaveValue('Family');
    await user.clear(name);
    await user.type(name, 'Close family');
    await user.click(screen.getByRole('button', { name: fr('readerListSave') }));
    expect(await screen.findByRole('alert')).toHaveTextContent(fr('apiError_READER_LIST_NAME_TAKEN'));
    expect(services.current.updateReaderList).toHaveBeenCalledWith(5, { name: 'Close family', memberIds: [2, 3] });

    await user.click(screen.getByRole('checkbox', { name: 'maya' }));
    await user.click(screen.getByRole('button', { name: fr('readerListSave') }));
    expect(services.current.updateReaderList).toHaveBeenLastCalledWith(5, { name: 'Close family', memberIds: [3] });
    await waitFor(() => expect(screen.queryByLabelText(fr('readerListName'))).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: fr('readerListNew') }));
    await user.click(screen.getByRole('button', { name: fr('cancel') }));
    expect(screen.queryByLabelText(fr('readerListName'))).not.toBeInTheDocument();
  });

  it('warns before deleting a list entries use, and says when it could not be deleted', async () => {
    const user = userEvent.setup();
    services.current.deleteReaderList.mockResolvedValueOnce({ data: null, error: 'readerListDeleteError' });
    render(withQueryClient(<ReaderListsSetting isDark={false} language="en" t={en} />));

    await user.click(await screen.findByRole('button', { name: en('readerListDelete', { name: 'Family' }) }));
    const confirm = screen.getByRole('alertdialog');
    expect(confirm).toHaveTextContent('2 entries are shared with it: its members will no longer read them');
    await user.click(within(confirm).getByRole('button', { name: en('delete') }));
    expect(services.current.deleteReaderList).toHaveBeenCalledWith(5);
    expect(await screen.findByRole('alert')).toHaveTextContent(en('readerListDeleteError'));
  });

  it('asks plainly before deleting an unused list, and says when none or none could be read', async () => {
    const user = userEvent.setup();
    services.current.fetchReaderLists.mockResolvedValueOnce({ data: { lists: [readerList(7, 'Old', [], 0)] }, error: null });
    const { unmount } = render(withQueryClient(<ReaderListsSetting isDark={false} language="en" t={en} />));
    expect(await screen.findByText(en('readerListNoMembers'))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: en('readerListDelete', { name: 'Old' }) }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent(en('readerListDeleteUnused', { name: 'Old' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: en('cancel') }));
    unmount();

    services.current.fetchReaderLists.mockResolvedValueOnce({ data: { lists: [] }, error: null });
    const empty = render(withQueryClient(<ReaderListsSetting isDark={false} language="en" t={en} />));
    expect(await screen.findByText(en('readerListsEmpty'))).toBeInTheDocument();
    empty.unmount();

    services.current.fetchReaderLists.mockResolvedValue({ data: null, error: 'readerListsLoadError' });
    render(withQueryClient(<ReaderListsSetting isDark={false} language="en" t={en} />));
    expect(await screen.findByRole('alert')).toHaveTextContent(en('readerListsLoadError'));
  });
});
