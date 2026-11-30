import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AdminAiUsage } from '../../services/api';
import { getTranslation } from '../../utils/translations';
import AdminAiUsagePage from './AdminAiUsagePage';

const services = { usage: vi.fn() };

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

const totals = (requests: number, totalTokens: number, cost: number) => ({
  requests, promptTokens: totalTokens - 10, completionTokens: 10, reasoningTokens: 0, totalTokens, cost,
});
const report = (days: 7 | 30 | 90): AdminAiUsage => ({
  days,
  since: '2026-11-23T09:00:00.000Z',
  totals: totals(3, 1_500, 0.004),
  byModel: [{ model: 'openai/gpt-4o-mini', ...totals(3, 1_500, 0.004) }],
  byKey: [{ key: 'personal', ...totals(3, 1_500, 0.004) }],
  topWriters: [{ id: 7, username: 'maya', aiDisabled: true, requests: 3, totalTokens: 1_500, cost: 0.004 }],
});

function renderPage(language: 'en' | 'fr' = 'en') {
  return render(
    <MemoryRouter>
      <AdminAiUsagePage theme="light" language={language} t={(key, params) => getTranslation(language, key, params)} />
    </MemoryRouter>,
  );
}

describe('AdminAiUsagePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    services.usage.mockImplementation(async (days: 7 | 30 | 90) => ({ data: report(days), error: null }));
  });

  it('reports thirty days by default, by model, key and writer, and another period on demand', async () => {
    renderPage();

    const models = await screen.findByRole('table', { name: 'By model' });
    expect(services.usage).toHaveBeenCalledWith(30);
    expect(within(models).getByRole('row', { name: /openai\/gpt-4o-mini/ })).toHaveTextContent('31,500$0.004');
    expect(within(screen.getByRole('table', { name: 'By key' })).getByText('Writers’ own keys')).toBeInTheDocument();
    const writers = screen.getByRole('table', { name: 'Top writers by tokens' });
    expect(within(writers).getByRole('link', { name: 'AI access for maya' })).toHaveAttribute('href', '/admin/ai-access?writer=7');
    expect(within(writers).getByText('AI off')).toBeInTheDocument();
    expect(screen.getByText('Since November 23, 2026')).toBeInTheDocument();
    expect(screen.queryByText('No AI usage in this period.')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: 'Last 90 days' }));
    await waitFor(() => expect(services.usage).toHaveBeenLastCalledWith(90));
    expect(screen.getByRole('radio', { name: 'Last 90 days' })).toBeChecked();
  });

  it('says when nothing was used, in French', async () => {
    services.usage.mockResolvedValue({
      data: { ...report(30), totals: totals(0, 0, 0), byModel: [], byKey: [], topWriters: [] },
      error: null,
    });
    renderPage('fr');

    expect(await screen.findByText('Aucune utilisation de l’IA sur cette période.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('offers to try again when the report cannot be loaded', async () => {
    services.usage.mockResolvedValueOnce({ data: null, error: null });
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('The AI usage could not be loaded.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('table', { name: 'By model' })).toBeInTheDocument();
  });
});
