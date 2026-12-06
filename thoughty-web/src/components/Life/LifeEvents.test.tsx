import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeEvent } from '../../services/api';
import { createTestQueryClient } from '../../test/queryClient';
import { FeatureFlagsContext } from '../FeatureFlags/featureFlags';
import LifeAreaEventsSection from './LifeAreaEventsSection';
import LifeEntryLinksBadge from './LifeEntryLinksBadge';
import LifeEntryLinksProvider from './LifeEntryLinksProvider';
import { area, lifeServiceMock, ok, refused, renderLife, t } from './life.test-helpers';
import { useEntryLifeEventAction } from './useEntryLifeEventAction';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const event = (overrides: Partial<LifeEvent> = {}): LifeEvent => ({
  id: 1, entryId: 120, date: '2021-06-25', title: 'Wedding', excerpt: '', areaId: 2, impact: 2, photos: [], ...overrides,
});
let life: ReturnType<typeof lifeServiceMock>;

/** An entry's menu item and badge, as the journal shows them. */
function Entry({ id, own = true, sealed = null }: Readonly<{ id: number; own?: boolean; sealed?: string | null }>) {
  const action = useEntryLifeEventAction({ id, date: '2021-06-25', title: 'Wedding', sealed_until: sealed }, own, false, 'en', t);
  return (
    <div>
      <LifeEntryLinksBadge entryId={id} isDark={false} language="en" t={t} />
      {action.action && <button type="button" onClick={action.action.onSelect}>{action.action.label}</button>}
      {action.dialog}
    </div>
  );
}

const renderEntries = (enabled = true) => render(
  <QueryClientProvider client={createTestQueryClient()}>
    <FeatureFlagsContext.Provider value={{ lifeErp: true }}>
      <MemoryRouter>
        <LifeEntryLinksProvider enabled={enabled}>
          <Entry id={120} />
          <Entry id={121} />
          <Entry id={122} own={false} />
          <Entry id={123} sealed="2030-01-01T00:00:00Z" />
        </LifeEntryLinksProvider>
      </MemoryRouter>
    </FeatureFlagsContext.Provider>
  </QueryClientProvider>,
);

describe('life events', () => {
  beforeEach(() => {
    life = lifeServiceMock();
    service.current = life;
    life.areas.mockResolvedValue(ok({ areas: [area({ id: 2, name: 'Socials', icon: '🫂' }), area({ id: 3, name: 'Old', archived: true })], limit: 50 }));
    life.events.mockResolvedValue(ok({ events: [event()], limit: 2000 }));
    life.mark.mockResolvedValue(ok(event({ entryId: 121, impact: -1 })));
    life.unmark.mockResolvedValue(ok({ success: true }));
  });

  it('marks an entry of the writer’s as a life event with an area and an impact, and shows the mark on it', async () => {
    const user = userEvent.setup();
    renderEntries();

    const badge = await screen.findByRole('link', { name: 'Life event, Very good: open the life timeline' });
    expect(badge).toHaveAttribute('href', '/life/timeline');
    expect(badge).toHaveTextContent('▲▲Life event');
    // Another writer's entry and a sealed time capsule cannot be marked
    expect(screen.getAllByRole('button', { name: /life event/ }).map((button) => button.textContent)).toEqual(['Change the life event', 'Mark as a life event']);

    await user.click(screen.getByRole('button', { name: 'Mark as a life event' }));
    const dialog = screen.getByRole('dialog', { name: 'Mark as a life event' });
    expect(within(dialog).getByLabelText('Area')).toHaveFocus();
    expect(within(dialog).getAllByRole('option').map((option) => option.textContent)).toEqual(['No area', '🫂 Socials']);
    expect(within(dialog).getByRole('radio', { name: 'Good' })).toBeChecked();
    await user.selectOptions(within(dialog).getByLabelText('Area'), '2');
    await user.click(within(dialog).getByRole('radio', { name: 'Hard' }));
    await user.click(within(dialog).getByRole('button', { name: 'Mark it' }));
    expect(life.mark).toHaveBeenCalledWith(121, { impact: -1, areaId: 2 });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(life.events).toHaveBeenCalledTimes(2);
  });

  it('changes a mark or takes it off, and says why when it cannot', async () => {
    const user = userEvent.setup();
    renderEntries();
    await user.click(await screen.findByRole('button', { name: 'Change the life event' }));
    let dialog = screen.getByRole('dialog', { name: 'Change the life event' });
    expect(within(dialog).getByLabelText('Area')).toHaveValue('2');
    expect(within(dialog).getByRole('radio', { name: 'Very good' })).toBeChecked();
    life.mark.mockResolvedValueOnce(refused('apiError_LIFE_EVENT_LIMIT_REACHED'));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('You have marked as many life events as you can.');

    await user.click(within(dialog).getByRole('button', { name: 'Take the mark off' }));
    expect(life.unmark).toHaveBeenCalledWith(120);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Change the life event' }));
    dialog = screen.getByRole('dialog', { name: 'Change the life event' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('offers nothing and reads nothing while Life tracking is off', async () => {
    renderEntries(false);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(life.events).not.toHaveBeenCalled();
  });

  it('lists an area’s achievements and misfortunes year by year', async () => {
    const user = userEvent.setup();
    life.events.mockResolvedValue(ok({
      events: [event(), event({ id: 2, entryId: 7, date: '2021-03-02', title: 'Breakup', impact: -1 }), event({ id: 3, entryId: 8, date: '2019-01-01', title: 'Moved', impact: 1 }), event({ id: 4, areaId: 9 })],
      limit: 2000,
    }));
    renderLife(<LifeAreaEventsSection area={area({ id: 2, name: 'Socials' })} language="en" t={t} />);

    const achievements = await screen.findByRole('region', { name: 'Achievements of 2021' });
    expect(within(achievements).getByRole('link', { name: 'Wedding' })).toHaveAttribute('href', '/journal?entry=120');
    expect(within(achievements).getByText(/June 25, 2021 · Very good/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Misfortunes of 2021' })).toHaveTextContent('Breakup');
    await user.selectOptions(screen.getByLabelText('Year'), '2019');
    expect(screen.getByRole('region', { name: 'Achievements of 2019' })).toHaveTextContent('Moved');
    expect(screen.getByRole('region', { name: 'Misfortunes of 2019' })).toHaveTextContent('No hard life event is marked in 2019.');
  });

  it('says when an area has no life event yet', async () => {
    life.events.mockResolvedValue(ok({ events: [event({ areaId: 9 })], limit: 2000 }));
    renderLife(<LifeAreaEventsSection area={area({ id: 2 })} language="en" t={t} />);
    expect(await screen.findByText(/No life event in this area yet/)).toBeInTheDocument();
  });
});
