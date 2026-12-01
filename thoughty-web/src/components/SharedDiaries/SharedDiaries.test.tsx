import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { DiaryMember, SharedDiary } from '../../services/api';
import { createTestQueryClient } from '../../test/queryClient';
import { getTranslation } from '../../utils/translations';
import { FeatureFlagsContext } from '../FeatureFlags/featureFlags';
import DiaryInviteAnswer from './DiaryInviteAnswer';
import DiaryMembersPanel from './DiaryMembersPanel';
import EntryAuthorChip from './EntryAuthorChip';
import SharedDiariesSection from './SharedDiariesSection';
import { isOtherMembersEntry } from './sharedEntries';

const services = {
  sharedWithMe: vi.fn(),
  members: vi.fn(),
  invite: vi.fn(),
  remove: vi.fn(),
  leave: vi.fn(),
  invites: vi.fn(),
  accept: vi.fn(),
  decline: vi.fn(),
  exportMine: vi.fn(),
};
const writers = vi.hoisted(() => ({ data: [] as Array<{ id: number; username: string; avatarUrl: null; followedAt: string }> }));
const download = vi.hoisted(() => vi.fn());

vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => services }));
vi.mock('../Messages/useWritersToMessage', () => ({ useWritersToMessage: () => writers }));
vi.mock('../../utils/downloadFile', () => ({ downloadBlob: download }));

const en = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const fr = (key: string, params?: Record<string, string | number>) => getTranslation('fr', key, params);
const person = (id: number, username: string) => ({ id, username, avatarUrl: null });
const member = (id: number, username: string, role: DiaryMember['role'], status: DiaryMember['status']): DiaryMember => ({
  writer: person(id, username), role, status, invitedAt: '2026-12-01T09:00:00.000Z', joinedAt: status === 'active' ? '2026-12-01T10:00:00.000Z' : null,
});
const family: SharedDiary = {
  id: 7, userId: 2, name: 'Family', icon: '🏡', color: null, visibility: 'private', isDefault: false, position: 0, goalType: null,
  goalTarget: null, defaultTemplateId: null, isLocked: false, aiMode: 'on', createdAt: '2026-11-01T00:00:00.000Z', coWriterCount: 1,
  owner: person(2, 'maya'), joinedAt: '2026-12-01T10:00:00.000Z',
};

function renderWith(children: ReactNode) {
  const queryClient = createTestQueryClient();
  render(<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>);
  return queryClient;
}

beforeEach(() => {
  for (const service of Object.values(services)) service.mockReset();
  writers.data = [];
  download.mockReset();
  services.invites.mockResolvedValue({ data: { invites: [] }, error: null });
  services.sharedWithMe.mockResolvedValue({ data: [], error: null });
});

describe('DiaryMembersPanel', () => {
  const diary = { id: 7, name: 'Family', isDefault: false, isLocked: false };
  const members = (list: DiaryMember[]) => ({ data: { members: list, isOwner: true, limit: 20 }, error: null });

  it('lists the writers and invites, invites a mutual follower not in the diary yet, and cancels an invite at once', async () => {
    writers.data = [{ ...person(3, 'sam'), followedAt: '' }, { ...person(4, 'lena'), followedAt: '' }];
    services.members.mockResolvedValue(members([member(1, 'ana', 'owner', 'active'), member(3, 'sam', 'coWriter', 'invited')]));
    services.invite.mockResolvedValue(members([member(1, 'ana', 'owner', 'active'), member(4, 'lena', 'coWriter', 'invited')]));
    services.remove.mockResolvedValue(members([member(1, 'ana', 'owner', 'active')]));
    renderWith(<DiaryMembersPanel diary={diary} theme="dark" t={en} />);

    const list = await screen.findByRole('list');
    expect(within(list).getByText('ana (you)')).toBeInTheDocument();
    expect(within(list).getByText('Owner')).toBeInTheDocument();
    expect(within(list).getByText('Invited')).toBeInTheDocument();
    const choices = screen.getByLabelText('Writer to invite');
    expect(within(choices).queryByRole('option', { name: 'sam' })).toBeNull();
    // What the diary holds once lena is invited, as the members are read again
    services.members.mockResolvedValue(members([member(1, 'ana', 'owner', 'active'), member(4, 'lena', 'coWriter', 'invited')]));
    fireEvent.change(choices, { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Invite' }));
    await waitFor(() => expect(services.invite).toHaveBeenCalledWith(7, 4));
    expect(await screen.findByText('lena')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel invite' }));
    await waitFor(() => expect(services.remove).toHaveBeenCalledWith(7, 4));
  });

  it('removes a co-writer only once confirmed, saying their entries stay, and shows why it failed', async () => {
    services.members.mockResolvedValue(members([member(1, 'ana', 'owner', 'active'), member(2, 'maya', 'coWriter', 'active')]));
    services.remove.mockResolvedValue({ data: null, error: 'apiError_SHARED_DIARY_OWNER_ONLY' });
    renderWith(<DiaryMembersPanel diary={diary} theme="light" t={fr} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Retirer' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent('maya ne verra plus Family et n’y écrira plus. Les entrées qu’il a écrites y restent, à vous, et deviennent privées.');
    expect(services.remove).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Retirer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Seul le propriétaire de ce journal peut faire cela.');
  });

  it('says when no one is left to invite, when the diary is full, and when it cannot be shared', async () => {
    services.members.mockResolvedValue(members([]));
    const { unmount } = render(
      <QueryClientProvider client={createTestQueryClient()}>
        <DiaryMembersPanel diary={diary} theme="dark" t={en} />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('No one else to invite: only writers who follow you and whom you follow can be.')).toBeInTheDocument();
    unmount();

    services.members.mockResolvedValue({ data: { members: [member(1, 'ana', 'owner', 'active')], isOwner: true, limit: 1 }, error: null });
    renderWith(<DiaryMembersPanel diary={diary} theme="dark" t={en} />);
    expect(await screen.findByText('This diary has 1 writers, invites included: as many as it can hold.')).toBeInTheDocument();

    renderWith(<DiaryMembersPanel diary={{ ...diary, isDefault: true }} theme="dark" t={en} />);
    expect(screen.getByText('Your default diary, a locked diary and your memoir’s diary cannot be shared.')).toBeInTheDocument();
  });

  it('says when the writers could not be loaded', async () => {
    services.members.mockResolvedValue({ data: null, error: 'sharedDiariesLoadError' });
    renderWith(<DiaryMembersPanel diary={diary} theme="dark" t={en} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('The shared diaries could not be loaded.');
  });
});

describe('SharedDiariesSection', () => {
  it('shows nothing without invites or shared diaries', async () => {
    renderWith(<SharedDiariesSection theme="dark" t={en} />);
    await waitFor(() => expect(services.sharedWithMe).toHaveBeenCalled());
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('lists the invites to answer and the diaries shared with the writer, with their owner', async () => {
    services.invites.mockResolvedValue({
      data: { invites: [{ diary: { id: 9, name: 'Trip', icon: '✈️', color: null }, owner: person(3, 'sam'), invitedAt: '2026-12-01T09:00:00.000Z' }] },
      error: null,
    });
    services.sharedWithMe.mockResolvedValue({ data: [family], error: null });
    services.accept.mockResolvedValue({ data: { ...family, id: 9 }, error: null });
    renderWith(<SharedDiariesSection theme="dark" t={en} />);

    expect(await screen.findByText('sam invites you to write in ✈️ Trip')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Shared with you' })).toBeInTheDocument();
    expect(screen.getByText('Owned by maya')).toBeInTheDocument();
    // The owner's settings that apply to every member: its AI and its starting template
    expect(screen.getByText("maya chooses its AI (On) and its starting template. Your entries here start private.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Accept' }));
    await waitFor(() => expect(services.accept).toHaveBeenCalledWith(9));
  });

  it('asks before leaving, saying the entries stay with the owner, and offers to download them first', async () => {
    services.sharedWithMe.mockResolvedValue({ data: [family], error: null });
    services.exportMine.mockResolvedValueOnce(null).mockResolvedValueOnce({ blob: new Blob(['{}']), filename: 'family.json' });
    services.leave.mockResolvedValue({ data: { success: true }, error: null });
    renderWith(<SharedDiariesSection theme="light" t={en} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Leave' }));
    const question = screen.getByRole('region', { name: 'Leave Family?' });
    expect(question).toHaveTextContent('The entries you wrote in Family stay in it, as maya’s, and you will no longer see them. To keep a copy, press Export my entries first.');
    await waitFor(() => expect(within(question).getByRole('heading')).toHaveFocus());

    fireEvent.click(within(question).getByRole('button', { name: 'Export my entries' }));
    expect(await within(question).findByRole('alert')).toHaveTextContent('Your entries could not be downloaded.');
    fireEvent.click(within(question).getByRole('button', { name: 'Export my entries' }));
    expect(await within(question).findByRole('status')).toHaveTextContent('Your entries in Family were downloaded.');
    expect(download).toHaveBeenCalledWith(expect.any(Blob), 'family.json');
    expect(services.exportMine).toHaveBeenCalledWith(7, expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));

    fireEvent.click(within(question).getByRole('button', { name: 'Leave' }));
    await waitFor(() => expect(services.leave).toHaveBeenCalledWith(7));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Leave Family?' })).toBeNull());
  });

  it('keeps the question open and says why when leaving failed, and closes it on Cancel', async () => {
    services.sharedWithMe.mockResolvedValue({ data: [family], error: null });
    services.leave.mockResolvedValue({ data: null, error: 'sharedDiaryLeaveError' });
    renderWith(<SharedDiariesSection theme="dark" t={fr} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Quitter' }));
    const question = screen.getByRole('region', { name: 'Quitter Family ?' });
    fireEvent.click(within(question).getByRole('button', { name: 'Quitter' }));
    expect(await within(question).findByRole('alert')).toHaveTextContent('Vous n’avez pas pu quitter ce journal. Réessayez.');
    fireEvent.click(within(question).getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('region', { name: 'Quitter Family ?' })).toBeNull();
  });

  it('lists none of them while shared diaries are off', async () => {
    services.sharedWithMe.mockResolvedValue({ data: [family], error: null });
    renderWith(
      <FeatureFlagsContext.Provider value={{ sharedDiaries: false }}>
        <SharedDiariesSection theme="dark" t={en} />
      </FeatureFlagsContext.Provider>,
    );
    await waitFor(() => expect(services.invites).toHaveBeenCalled());
    expect(services.sharedWithMe).not.toHaveBeenCalled();
    expect(screen.queryByText('Family')).toBeNull();
  });
});

describe('DiaryInviteAnswer', () => {
  it('declines, says so, and tells who asked', async () => {
    services.decline.mockResolvedValue({ data: { success: true }, error: null });
    const onAnswered = vi.fn();
    renderWith(<DiaryInviteAnswer diaryId={9} onAnswered={onAnswered} t={en} />);

    fireEvent.click(screen.getByRole('button', { name: 'Decline' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Decline ✓');
    expect(onAnswered).toHaveBeenCalledWith(false);
  });

  it('keeps the buttons and says why when the answer was not saved', async () => {
    services.accept.mockResolvedValue({ data: null, error: 'apiError_SHARED_DIARY_INVITE_NOT_FOUND' });
    renderWith(<DiaryInviteAnswer diaryId={9} t={fr} />);

    fireEvent.click(screen.getByRole('button', { name: 'Accepter' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Cette invitation ne vous attend plus.');
    expect(screen.getByRole('button', { name: 'Accepter' })).toBeEnabled();
  });
});

describe('EntryAuthorChip', () => {
  const author = (fields: Partial<{ id: number | null; username: string | null; you: boolean; formerMember: boolean }> = {}) => ({
    author: { id: 2, username: 'maya', avatarUrl: null, you: false, formerMember: false, ...fields },
  });

  it('names who wrote the entry: another member, the reader, or a member who left', () => {
    const { rerender } = render(<EntryAuthorChip entry={author()} t={en} />);
    expect(screen.getByText('Written by maya')).toBeInTheDocument();
    rerender(<EntryAuthorChip entry={author({ you: true })} t={fr} />);
    expect(screen.getByText('Écrit par vous')).toBeInTheDocument();
    rerender(<EntryAuthorChip entry={author({ formerMember: true, id: null, username: null })} t={en} />);
    expect(screen.getByText('Written by a former member, who left the diary')).toBeInTheDocument();
    rerender(<EntryAuthorChip entry={{}} t={en} />);
    expect(screen.queryByText(/Written by/)).toBeNull();
  });

  it('tells another member’s entry from the reader’s own and from one left behind', () => {
    expect(isOtherMembersEntry(author())).toBe(true);
    expect(isOtherMembersEntry(author({ you: true }))).toBe(false);
    expect(isOtherMembersEntry(author({ formerMember: true }))).toBe(false);
    expect(isOtherMembersEntry({})).toBe(false);
  });
});
