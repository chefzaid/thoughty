import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeEra, LifeEvent, LifeValue } from '../../services/api';
import { QuietModeOn } from '../../test/quietMode';
import LifeTimelinePage from './LifeTimelinePage';
import { area, lifeServiceMock, metric, ok, renderLife, t } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));

const era = (overrides: Partial<LifeEra>): LifeEra => ({
  id: 1, name: 'With Sam', startDate: '2018-05-01', endDate: null, color: null, emoji: '💞', note: null, areaId: 2, state: 'In a relationship', rating: 5,
  createdAt: '', updatedAt: '', ...overrides,
});
const event = (overrides: Partial<LifeEvent>): LifeEvent => ({
  id: 1, entryId: 10, date: '2021-06-25', title: 'Wedding', excerpt: 'The best day', areaId: 2, impact: 2, photos: [], ...overrides,
});
const value = (metricId: number, period: string, number: number): LifeValue => ({ metricId, period, value: number, text: null, notApplicable: false, counted: false });
let life: ReturnType<typeof lifeServiceMock>;

describe('LifeTimelinePage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-03-10T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    life.areas.mockResolvedValue(ok({ areas: [area({ id: 1, name: 'Work', icon: '💼' }), area({ id: 2, name: 'Socials', icon: '🫂' })], limit: 50 }));
    life.inputs.mockResolvedValue(ok({
      metrics: [metric({ id: 1, areaId: 1 }), metric({ id: 2, areaId: 2 })],
      logs: [{ id: 5, areaId: 2, name: 'Trips', icon: '✈️', position: 0, archived: false, fields: [], itemCount: 2, createdAt: '', updatedAt: '' }],
    }));
    life.values.mockImplementation(async (areaId: number) => ok({ values: areaId === 1 ? [value(1, '2021-05', 4), value(1, '2021-06', 2)] : [value(2, '2021-06', 5)] }));
    life.list.mockResolvedValue(ok({ lifeEras: [era({}), era({ id: 2, name: 'At Acme', startDate: '2020-01-01', endDate: '2022-12-31', areaId: 1, state: 'Employed', rating: null, emoji: null })], limit: 100 }));
    life.events.mockResolvedValue(ok({
      events: [
        event({ id: 1, entryId: 10, date: '2021-03-02', title: 'Breakup', impact: -1, photos: [{ id: 8, storedFilename: 'a.webp', originalFilename: 'Rain.webp' }] }),
        event({ id: 2, entryId: 11 }),
        event({ id: 3, entryId: 12, date: '2025-01-10', title: null, areaId: null, impact: 0 }),
      ],
      limit: 2000,
    }));
    life.items.mockResolvedValue(ok({ items: [
      { id: 7, logId: 5, title: 'Lisbon', status: 'done', occurredOn: '2021-08-01', endedOn: '2021-08-09', values: [], createdAt: '', updatedAt: '' },
      { id: 8, logId: 5, title: 'Iceland', status: 'wishlist', occurredOn: '2027-01-01', endedOn: null, values: [], createdAt: '', updatedAt: '' },
    ] }));
  });

  afterEach(() => vi.useRealTimers());

  it('draws the whole life, zooms into a decade, a year and a month, and moves earlier and later', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<LifeTimelinePage t={t} />, '/life/timeline');

    expect(await screen.findByRole('heading', { level: 2, name: 'Your whole life: 2010–2026' })).toBeInTheDocument();
    const drawing = screen.getByRole('group', { name: 'Life timeline' });
    expect(drawing).toHaveAccessibleDescription('Shown here — life eras: 2; life events: 3; log items: 1. Show as list reads them in order.');
    expect(within(drawing).getByRole('button', { name: 'June 25, 2021: Wedding (Very good, Socials)' })).toHaveTextContent('▲▲');
    expect(within(drawing).getByRole('button', { name: 'January 10, 2025: Untitled entry (Neutral, No area)' })).toHaveTextContent('●');
    expect(screen.getByRole('button', { name: 'Earlier' })).toBeDisabled();

    await user.click(within(drawing).getByRole('button', { name: 'Zoom into 2020' }));
    expect(screen.getByRole('heading', { level: 2, name: 'The decade 2020–2029' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Zoom into 2021' }));
    expect(screen.getByRole('heading', { level: 2, name: 'The year 2021' })).toBeInTheDocument();
    // The year's achievements and misfortunes follow the year shown
    expect(screen.getByRole('region', { name: 'Achievements of 2021' })).toHaveTextContent('Wedding');
    expect(screen.getByRole('region', { name: 'Misfortunes of 2021' })).toHaveTextContent('Breakup');
    await user.click(screen.getByRole('button', { name: 'Zoom into Jun' }));
    expect(screen.getByRole('heading', { level: 2, name: 'June 2021' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Later' }));
    expect(screen.getByRole('heading', { level: 2, name: 'July 2021' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Zoom out' }));
    await user.click(screen.getByRole('button', { name: 'Earlier' }));
    expect(screen.getByRole('heading', { level: 2, name: 'The year 2020' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Zoom out' }));
    await user.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Your whole life: 2010–2026' })).toBeInTheDocument();
  });

  it('opens an event’s card with its words, photos and entry, and lists the same things as a table', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<LifeTimelinePage t={t} />, '/life/timeline');

    await user.click(await screen.findByRole('button', { name: 'March 2, 2021: Breakup (Hard, Socials)' }));
    const card = screen.getByRole('article', { name: 'Breakup' });
    expect(card).toHaveTextContent('March 2, 2021 · 🫂 Socials · ▼ Hard');
    expect(within(card).getByRole('img', { name: 'Rain.webp' })).toHaveAttribute('src', '/api/attachments/file/a.webp');
    expect(within(card).getByRole('link', { name: 'Open the entry' })).toHaveAttribute('href', expect.stringContaining('10'));
    await user.click(within(card).getByRole('button', { name: 'Close this life event' }));
    expect(screen.queryByRole('article')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Show as list' }));
    const table = screen.getByRole('table', { name: 'Life eras, life events and log items, in order' });
    const rows = within(table).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell')[0]!.textContent);
    expect(rows).toEqual(['💞 With Sam · In a relationship · 5/5', 'At Acme · Employed', 'Breakup', 'Wedding', 'Lisbon', 'Untitled entry']);
    expect(within(table).getByRole('rowheader', { name: 'August 1, 2021 to August 9, 2021' })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Scores of this period' })).toHaveTextContent('2021');
    await user.click(within(table).getByRole('button', { name: 'Wedding' }));
    expect(screen.getByRole('article', { name: 'Wedding' })).toBeInTheDocument();
  });

  it('narrows everything to one area, and says only what it shows in quiet mode', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<QuietModeOn><LifeTimelinePage t={t} /></QuietModeOn>, '/life/timeline');

    const drawing = await screen.findByRole('group', { name: 'Life timeline' });
    expect(drawing).toHaveAccessibleDescription('Life eras, life events and log items of this period. Show as list reads them in order.');
    await user.selectOptions(screen.getByLabelText('Area'), '1');
    expect(within(drawing).queryAllByRole('button', { name: /Socials/ })).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Show as list' }));
    expect(screen.getByRole('table', { name: 'Life eras, life events and log items, in order' })).toHaveTextContent('At Acme');
    expect(screen.getByRole('table', { name: 'Life eras, life events and log items, in order' })).not.toHaveTextContent('Lisbon');
    expect(screen.getByRole('region', { name: 'Achievements of 2026' })).toHaveTextContent('No life event that went well is marked in 2026.');
  });
});
