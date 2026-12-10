import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createTestQueryClient } from '../../test/queryClient';
import { getTranslation } from '../../utils/translations';
import LifeOnThisDaySection from './LifeOnThisDaySection';

const service = vi.hoisted(() => ({ items: vi.fn() }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));

const t = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const item = (fields: Record<string, unknown>) => ({ itemId: 1, title: 'Lisbon', logId: 4, logName: 'Trips', logIcon: '🧳', areaId: 2, occurredOn: '2025-12-08', endedOn: '2025-12-14', day: '2025-12-10', yearsAgo: 1, ...fields });

function renderSection() {
  const onOpenArea = vi.fn();
  const view = render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter><LifeOnThisDaySection language="en" onOpenArea={onOpenArea} t={t} /></MemoryRouter>
    </QueryClientProvider>,
  );
  return { onOpenArea, ...view };
}

describe('LifeOnThisDaySection', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T10:00:00'));
    service.items.mockReset();
  });

  afterEach(() => vi.useRealTimers());

  it('groups the log items of this day by how many years ago, each opening its area', async () => {
    service.items.mockResolvedValue({ data: { items: [item({}), item({ itemId: 2, title: 'Kyoto', yearsAgo: 5, occurredOn: '2021-12-10', endedOn: null, logIcon: null })] }, error: null });
    const { onOpenArea } = renderSection();

    expect(await screen.findByRole('heading', { level: 3, name: 'On this day in your logs' })).toBeInTheDocument();
    expect(service.items).toHaveBeenCalledWith('2026-12-10');
    const lisbon = screen.getByRole('link', { name: /^Lisbon/ });
    expect(lisbon).toHaveAttribute('href', '/life/2');
    expect(lisbon).toHaveTextContent('🧳 Trips · December 8, 2025 to December 14, 2025');
    expect(within(lisbon).getByText('Lisbon')).toHaveClass('privacy-text');
    expect(screen.getByRole('link', { name: /^Kyoto/ })).toHaveTextContent('Trips · December 10, 2021');
    expect(screen.getByText('1 year ago')).toBeInTheDocument();
    expect(screen.getByText('5 years ago')).toBeInTheDocument();
    vi.useRealTimers();
    await userEvent.click(lisbon);
    expect(onOpenArea).toHaveBeenCalled();
  });

  it('shows nothing without an item, or when they cannot be read', async () => {
    service.items.mockResolvedValue({ data: { items: [] }, error: null });
    const { container, unmount } = renderSection();
    await vi.waitFor(() => expect(service.items).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
    unmount();
    service.items.mockResolvedValue({ data: null, error: 'lifeLoadFailed' });
    expect(renderSection().container).toBeEmptyDOMElement();
  });
});
