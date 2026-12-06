import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import LifeEventOnSave from './LifeEventOnSave';

const service = vi.hoisted(() => ({ mark: vi.fn(), unmark: vi.fn(), events: vi.fn() }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service }));

const t = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const renderIt = () => render(
  <QueryClientProvider client={new QueryClient()}>
    <LifeEventOnSave entryId={9} mark={{ impact: -1, areaId: 5 }} theme="dark" t={t} />
  </QueryClientProvider>,
);

describe('LifeEventOnSave', () => {
  beforeEach(() => vi.clearAllMocks());

  it('marks the entry just saved as a life event, showing nothing', async () => {
    service.mark.mockResolvedValue({ data: { id: 1 } });
    renderIt();

    await waitFor(() => expect(service.mark).toHaveBeenCalledWith(9, { impact: -1, areaId: 5 }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says so when the mark fails, the entry staying saved', async () => {
    service.mark.mockResolvedValue({ error: 'LIFE_EVENT_LIMIT_REACHED' });
    renderIt();

    expect(await screen.findByRole('alert')).toHaveTextContent(/^Your entry is saved, but it couldn’t be marked as a life event: .+ Mark it from its More actions menu\.$/);
  });
});
