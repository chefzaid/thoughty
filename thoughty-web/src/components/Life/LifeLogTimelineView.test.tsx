import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { LifeLogItem } from '../../services/api';
import { t } from './life.test-helpers';
import LifeLogTimelineView from './LifeLogTimelineView';

const item = (id: number, title: string, occurredOn: string | null, endedOn: string | null = null) =>
  ({ id, logId: 4, title, status: 'done', occurredOn, endedOn, repeatEvery: null, repeatUntil: null, tags: [], values: [], createdAt: '', updatedAt: '' }) as LifeLogItem;
const items = [item(1, 'Lisbon', '2025-12-28', '2026-01-03'), item(2, 'Dune', '2025-03-10'), item(3, 'Someday', null)];

describe('LifeLogTimelineView', () => {
  it('shows each year the items covered, the latest first, each bar named with its days and opening its form', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(<LifeLogTimelineView items={items} language="en" onEdit={onEdit} t={t} />);

    expect(screen.getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent)).toEqual(['2026', '2025']);
    const year2025 = screen.getByRole('region', { name: '2025' });
    expect(within(year2025).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      'Dune, March 10, 2025, Done',
      'Lisbon, December 28, 2025 – January 3, 2026, Done',
    ]);
    expect(within(screen.getByRole('region', { name: '2026' })).getByRole('button', { name: /^Lisbon/ })).toHaveClass('life-log-timeline-bar--before');
    expect(screen.getByText('1 item has no day, so it is not on the timeline.')).toBeInTheDocument();

    await user.click(within(year2025).getByRole('button', { name: /^Dune/ }));
    expect(onEdit).toHaveBeenCalledWith(items[1]);
  });

  it('shows an archived log’s items without opening them', () => {
    render(<LifeLogTimelineView items={items} language="en" onEdit={null} t={t} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getAllByText('Lisbon')[0]).toHaveClass('privacy-text');
  });
});
