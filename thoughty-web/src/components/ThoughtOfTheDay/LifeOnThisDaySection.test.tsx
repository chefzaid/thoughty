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

    expect(await screen.findByRole('heading', { level: 3, name: 'On this day in Life tracking' })).toBeInTheDocument();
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

  it('shows the daily values of this day with the items, a rating out of its scale with its label, the others with their unit', async () => {
    const value = (fields: Record<string, unknown>) => ({ day: '2025-12-10', areaId: 3, areaName: 'Life', areaIcon: '🙂', unit: null, minValue: null, maxValue: null, labels: [], yearsAgo: 1, ...fields });
    service.items.mockResolvedValue({
      data: {
        items: [item({})],
        values: [
          value({ metricId: 7, metricName: 'Mood', type: 'rating', minValue: 1, maxValue: 5, labels: [{ value: 4, label: 'Good' }], value: 4 }),
          value({ metricId: 8, metricName: 'Sleep', type: 'duration', unit: 'hours', value: 7.5 }),
          value({ metricId: 9, metricName: 'Reading', type: 'duration', unit: 'minutes', value: 45 }),
          value({ metricId: 10, metricName: 'Weight', type: 'number', unit: 'kg', value: 71.2 }),
          value({ metricId: 11, metricName: 'Walked', type: 'boolean', value: 1, yearsAgo: 3, day: '2023-12-10' }),
        ],
      },
      error: null,
    });
    renderSection();

    const mood = await screen.findByRole('link', { name: /^Mood/ });
    expect(mood).toHaveAttribute('href', '/life/3');
    expect(mood).toHaveTextContent('Mood 4/5, Good🙂 Life · What you recorded');
    expect(within(mood).getByText('4/5, Good')).toHaveClass('privacy-text');
    expect(screen.getByRole('link', { name: /^Sleep/ })).toHaveTextContent('Sleep 7:30');
    expect(screen.getByRole('link', { name: /^Reading/ })).toHaveTextContent('Reading 45 minutes');
    expect(screen.getByRole('link', { name: /^Weight/ })).toHaveTextContent('Weight 71.2 kg');
    expect(screen.getByRole('link', { name: /^Walked/ })).toHaveTextContent('Walked Yes');
    expect(screen.getByText('3 years ago')).toBeInTheDocument();
  });

  it('shows the values alone on a day without items', async () => {
    service.items.mockResolvedValue({ data: { items: [], values: [{ day: '2025-12-10', areaId: 3, areaName: 'Life', areaIcon: null, metricId: 7, metricName: 'Mood', type: 'rating', unit: null, minValue: 1, maxValue: 5, labels: [], value: 3, yearsAgo: 1 }] }, error: null });
    renderSection();
    expect(await screen.findByRole('link', { name: /^Mood/ })).toHaveTextContent('Mood 3/5Life · What you recorded');
  });

  it('shows upcoming planned appointments and check-ups with countdowns in Highlights', async () => {
    service.items.mockResolvedValue({
      data: {
        items: [],
        values: [],
        upcoming: [
          { itemId: 40, title: 'Dentist check-up', logId: 8, logName: 'Appointments', logIcon: '🩺', areaId: 2, areaName: 'Health', occurredOn: '2026-12-11', endedOn: null, daysUntil: 1 },
        ],
      },
      error: null,
    });
    renderSection();
    expect(await screen.findByRole('heading', { level: 3, name: 'Upcoming appointments & plans' })).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /^Dentist check-up/ });
    expect(link).toHaveAttribute('href', '/life/2');
    expect(link).toHaveTextContent('Tomorrow · 🩺 Appointments · December 11, 2026');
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
