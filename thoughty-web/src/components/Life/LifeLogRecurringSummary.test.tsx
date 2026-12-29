import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeLog, LifeLogItem } from '../../services/api';
import { t } from './life.test-helpers';
import LifeLogRecurringSummary from './LifeLogRecurringSummary';

const subscriptions: LifeLog = {
  id: 4, areaId: 1, name: 'Subscriptions', icon: '💳', position: 0, archived: false, itemCount: 2,
  fields: [
    { id: 10, logId: 4, name: 'Cost', type: 'money', minValue: 0, maxValue: null, unit: '€', labels: [], position: 0 },
  ],
};

const makeItem = (overrides: Partial<LifeLogItem>, cost?: number): LifeLogItem => ({
  id: 1, logId: 4, title: 'Music', status: 'in_progress', occurredOn: '2026-01-20', endedOn: null,
  repeatEvery: 'month', repeatUntil: null, tags: [], createdAt: '', updatedAt: '',
  values: cost === undefined ? [] : [{ fieldId: 10, value: cost, text: null, date: null }],
  ...overrides,
});

describe('LifeLogRecurringSummary', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing when a log has no active repeating items', () => {
    const { container } = render(
      <LifeLogRecurringSummary log={subscriptions} items={[makeItem({ repeatEvery: null })]} language="en" onEdit={vi.fn()} t={t} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('shows monthly and yearly totals, upcoming renewals, and lets the writer review an item or expand all', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const items = [
      makeItem({ id: 1, title: 'Music', occurredOn: '2026-01-20', repeatEvery: 'month' }, 10),
      makeItem({ id: 2, title: 'Cloud backup', occurredOn: '2025-11-10', repeatEvery: 'year' }, 60),
    ];

    render(<LifeLogRecurringSummary log={subscriptions} items={items} language="en" onEdit={onEdit} t={t} />);

    expect(screen.getByRole('region', { name: 'Recurring costs & renewals' })).toBeInTheDocument();
    expect(screen.getByText('2 active')).toBeInTheDocument();
    expect(screen.getByText('15 €')).toBeInTheDocument();
    expect(screen.getByText('180 €')).toBeInTheDocument();
    expect(screen.getByText('Music')).toBeInTheDocument();
    expect(screen.queryByText('Cloud backup')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Review' }));
    expect(onEdit).toHaveBeenCalledWith(items[0]);

    await user.click(screen.getByRole('button', { name: 'Show all (2)' }));
    expect(screen.getByText('Cloud backup')).toBeInTheDocument();
  });
});
