import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ModerationCase } from '../../services/api';
import { getTranslation } from '../../utils/translations';
import { buildDecision, endOfDay } from './moderationDecision';
import ModerationPage from './ModerationPage';

const services = { listCases: vi.fn(), decide: vi.fn(), listRestrictedWriters: vi.fn(), lift: vi.fn() };

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

const reportedCase = (id: number, overrides: Partial<ModerationCase> = {}): ModerationCase => ({
  entry: {
    id,
    date: '2026-11-27',
    title: null,
    content: `Reported words ${id}`,
    format: 'plain',
    visibility: 'public',
    moderationStatus: 'visible',
    writer: { id: 5, username: 'maya', sharingSuspendedUntil: null, sharingBanned: false },
  },
  reasons: [{ reason: 'violence', count: 2 }, { reason: 'hate', count: 1 }],
  reporterCount: 3,
  severity: 'high',
  aiResults: [
    { reason: 'violence', subject: 'entry', status: 'checked', severity: 'high', rationale: 'A direct threat.' },
    { reason: 'hate', subject: 'entry', status: 'not_checked', severity: null, rationale: null },
    { reason: 'violence', subject: 'entry', status: 'pending', severity: null, rationale: null },
  ],
  notes: ['It names a place'],
  firstReportedAt: '2026-11-28T09:00:00.000Z',
  aiChat: null,
  ...overrides,
});

function renderPage(language: 'en' | 'fr' = 'en', theme: 'light' | 'dark' = 'dark') {
  return render(<ModerationPage theme={theme} language={language} t={(key, params) => getTranslation(language, key, params)} />);
}

describe('ModerationPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    services.listCases.mockResolvedValue({ data: { cases: [reportedCase(42)] }, error: null });
    services.decide.mockResolvedValue({ data: { entryId: 42, outcome: 'uphold', resolvedReports: 3, actions: [] }, error: null });
    services.listRestrictedWriters.mockResolvedValue({ data: { writers: [] }, error: null });
  });

  it('shows each case with its entry, its reasons, its reporters, the AI result and the notes, never who reported', async () => {
    renderPage();

    const card = await screen.findByRole('article', { name: 'By maya, November 27, 2026' });
    expect(within(card).getByText('Reported words 42').closest('.privacy-text')).not.toBeNull();
    expect(within(card).getByText('Reported by 3 readers')).toBeInTheDocument();
    expect(within(card).getByText('High severity')).toHaveClass('moderation-severity', 'high');
    expect(within(card).getByText('Violence or threats: 2')).toBeInTheDocument();
    expect(within(card).getByText('A direct threat.').closest('li')).toHaveTextContent('Violence or threats · High severity');
    expect(within(card).getByText(/Not checked by AI/)).toBeInTheDocument();
    expect(within(card).getByText(/Waiting for the AI pre-check/)).toBeInTheDocument();
    expect(within(card).getByText('It names a place')).toBeInTheDocument();
    expect(within(card).getByRole('combobox', { name: 'Reason the writer is told' })).toHaveValue('violence');
  });

  it('upholds with the actions chosen, then takes the case off the list', async () => {
    renderPage();
    const card = await screen.findByRole('article');

    fireEvent.click(within(card).getByRole('button', { name: 'Uphold' }));
    expect(within(card).getByRole('alert')).toHaveTextContent('Choose at least one action.');
    fireEvent.click(within(card).getByRole('checkbox', { name: 'Ask the writer to make it private' }));
    fireEvent.click(within(card).getByRole('button', { name: 'Uphold' }));
    expect(within(card).getByRole('alert')).toHaveTextContent('Choose a date for each action that needs one.');
    fireEvent.change(within(card).getByLabelText('By'), { target: { value: '2099-12-02' } });
    fireEvent.change(within(card).getByRole('combobox', { name: 'In the feed' }), { target: { value: 'hidden' } });
    fireEvent.change(within(card).getByRole('combobox', { name: 'Reason the writer is told' }), { target: { value: 'hate' } });
    fireEvent.click(within(card).getByRole('button', { name: 'Uphold' }));

    await waitFor(() => expect(services.decide).toHaveBeenCalledWith(42, {
      outcome: 'uphold',
      reason: 'hate',
      privateBy: endOfDay('2099-12-02'),
      hide: 'hidden',
    }));
    expect(await screen.findByText('No open report. Nothing waits for a decision.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Decision saved for the entry by maya.');
  });

  it('shows the reports of the AI chat shared under the entry, its messages, and removes it alone', async () => {
    const aiChat = { reportCount: 1, sharedAt: '2026-11-28T08:00:00.000Z', messages: [
      { role: 'user' as const, content: 'Tell me they deserve it' },
      { role: 'assistant' as const, content: 'I cannot help with that.' },
    ] };
    services.listCases.mockResolvedValue({ data: { cases: [reportedCase(42, {
      aiChat,
      aiResults: [{ reason: 'harassment', subject: 'ai_chat', status: 'checked', severity: 'medium', rationale: 'Hostile.' }],
    })] }, error: null });
    renderPage();
    const card = await screen.findByRole('article');

    expect(within(card).getByText('1 report is about the AI chat shared under it.')).toBeInTheDocument();
    expect(within(card).getByText('Read the shared AI chat')).toBeInTheDocument();
    expect(within(card).getByText('Tell me they deserve it').closest('ol')).toHaveClass('privacy-text');
    expect(within(card).getByText(/· AI chat ·/)).toBeInTheDocument();
    fireEvent.click(within(card).getByRole('checkbox', { name: 'Remove the shared AI chat, with its likes and comments' }));
    fireEvent.click(within(card).getByRole('button', { name: 'Uphold' }));

    await waitFor(() => expect(services.decide).toHaveBeenCalledWith(42, { outcome: 'uphold', reason: 'violence', removeAiChat: true }));
  });

  it('says a reported AI chat was unshared since, with nothing to remove', async () => {
    services.listCases.mockResolvedValue({ data: { cases: [reportedCase(42, { aiChat: { reportCount: 2, sharedAt: null, messages: null } })] }, error: null });
    renderPage('fr');
    const card = await screen.findByRole('article');

    expect(within(card).getByText('2 signalements portent sur la discussion IA partagée sous l’entrée.')).toBeInTheDocument();
    expect(within(card).getByText('Son auteur ne la partage plus.')).toBeInTheDocument();
    expect(within(card).queryByRole('checkbox', { name: /discussion IA/ })).not.toBeInTheDocument();
  });

  it('dismisses without any action, and keeps the case with the API’s reason when it refuses', async () => {
    services.decide.mockResolvedValueOnce({ data: null, error: 'apiError_MODERATION_CASE_NOT_FOUND' });
    renderPage();
    const card = await screen.findByRole('article');

    fireEvent.click(within(card).getByRole('radio', { name: 'Dismiss the reports' }));
    expect(within(card).queryByRole('checkbox')).not.toBeInTheDocument();
    fireEvent.click(within(card).getByRole('button', { name: 'Dismiss' }));

    expect(await within(card).findByRole('alert')).toHaveTextContent('This entry has no open report any more.');
    expect(services.decide).toHaveBeenCalledWith(42, { outcome: 'dismiss' });
    expect(screen.getByRole('article')).toBeInTheDocument();
  });

  it('suspends or bans, never both, and shows what the writer already lives with, in French', async () => {
    services.listCases.mockResolvedValue({
      data: {
        cases: [reportedCase(43, {
          severity: null,
          entry: {
            ...reportedCase(43).entry,
            title: 'Titre',
            visibility: 'selected',
            moderationStatus: 'hidden',
            writer: { id: 5, username: 'maya', sharingSuspendedUntil: '2026-12-01T00:00:00.000Z', sharingBanned: false },
          },
          notes: [],
        })],
      },
      error: null,
    });
    renderPage('fr', 'light');
    const card = await screen.findByRole('article', { name: 'Titre' });

    expect(within(card).getByText('Non évaluée par l’IA')).toBeInTheDocument();
    expect(within(card).getByText('Partagée avec des personnes choisies')).toBeInTheDocument();
    expect(within(card).getByText('Masquée du fil')).toBeInTheDocument();
    expect(within(card).getByText(/Partages suspendus jusqu’au/)).toBeInTheDocument();
    fireEvent.click(within(card).getByRole('checkbox', { name: 'Suspendre les partages de l’auteur' }));
    fireEvent.change(within(card).getByLabelText('Jusqu’au'), { target: { value: '2099-01-31' } });
    fireEvent.click(within(card).getByRole('checkbox', { name: 'Exclure l’auteur des partages définitivement' }));
    fireEvent.click(within(card).getByRole('button', { name: 'Donner suite' }));

    expect(within(card).getByRole('alert')).toHaveTextContent('Choisissez une suspension ou une exclusion, pas les deux.');
    expect(services.decide).not.toHaveBeenCalled();
  });

  it('says when there is nothing to review, and lets the admin try again after a failure', async () => {
    services.listCases
      .mockResolvedValueOnce({ data: null, error: 'apiError_ADMIN_ONLY' })
      .mockResolvedValueOnce({ data: { cases: [] }, error: null });
    renderPage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Only an admin can do this.');
    fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No open report. Nothing waits for a decision.')).toBeInTheDocument();
    expect(await screen.findByText('No writer is suspended or banned from sharing.')).toBeInTheDocument();
    // The restricted writers wait for the queue, so a refused admin sees the refusal once
    expect(services.listRestrictedWriters).toHaveBeenCalledTimes(1);
  });

  it('builds every decision the form allows', () => {
    const draft = {
      outcome: 'uphold' as const, reason: 'spam' as const, askPrivate: false, privateBy: '', hide: '' as const,
      suspend: true, suspendUntil: '2099-01-31', ban: false, removeAiChat: false,
    };
    expect(buildDecision(draft)).toEqual({ outcome: 'uphold', reason: 'spam', suspendUntil: endOfDay('2099-01-31') });
    expect(buildDecision({ ...draft, suspend: false, ban: true })).toEqual({ outcome: 'uphold', reason: 'spam', ban: true });
    expect(buildDecision({ ...draft, hide: 'removed', suspend: false })).toEqual({ outcome: 'uphold', reason: 'spam', hide: 'removed' });
    expect(buildDecision({ ...draft, outcome: 'dismiss' })).toEqual({ outcome: 'dismiss' });
    expect(buildDecision({ ...draft, suspend: false, removeAiChat: true })).toEqual({ outcome: 'uphold', reason: 'spam', removeAiChat: true });
    expect(endOfDay('2099-01-31')).toBe(new Date(2099, 0, 31, 23, 59, 59).toISOString());
  });
});
