import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FeatureFlagsContext } from '../FeatureFlags/featureFlags';
import type { LifeEntryLink } from '../../services/api';
import { createTestQueryClient } from '../../test/queryClient';
import LifeAreaEntriesSection from './LifeAreaEntriesSection';
import LifeEntryLinksBadge from './LifeEntryLinksBadge';
import LifeEntryLinksProvider from './LifeEntryLinksProvider';
import LifeNotesSection from './LifeNotesSection';
import { area, lifeServiceMock, metric, ok, refused, renderLife, t } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const link = (changes: Partial<LifeEntryLink> = {}): LifeEntryLink => ({
  id: 31, entryId: 120, entryDate: '2026-06-02', entryTitle: 'A calm month', metricId: 6, metricName: 'Happiness', frequency: 'month',
  period: '2026-06', logItemId: null, logItemTitle: null, logId: null, logName: null, areaId: 1, areaName: 'Health', areaIcon: '🏃', ...changes,
});
let life: ReturnType<typeof lifeServiceMock>;
const onReport = vi.fn();

describe('Life tracking’s links to the journal', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    onReport.mockClear();
  });

  afterEach(() => vi.useRealTimers());

  it('lists the area’s notes on values and writes one about a recent period of a tracked metric', async () => {
    const user = userEvent.setup();
    life.entryLinks.mockResolvedValue(ok({ links: [link(), link({ id: 40, areaId: 2, metricName: 'Stress' })] }));
    life.createEntry.mockResolvedValue({ success: true, entryId: 121 });
    life.linkEntry.mockResolvedValue(ok(link({ id: 32 })));
    const sleep = metric({ id: 7, name: 'Sleep', frequency: 'week', labels: [] });
    renderLife(<LifeNotesSection area={area({ diaryId: null })} metrics={[metric(), sleep, metric({ id: 8, name: 'Old', archived: true })]} language="en" onReport={onReport} t={t} />);

    const notes = await screen.findByRole('list');
    expect(within(notes).getAllByRole('listitem')).toHaveLength(1);
    expect(within(notes).getByText('Happiness · June 2026')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Write a note' }));
    expect(screen.getByRole('combobox', { name: 'Metric' })).toHaveDisplayValue('Happiness');
    expect(screen.queryByRole('option', { name: 'Old' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Metric' }), 'Sleep');
    expect(screen.getByRole('combobox', { name: 'Period' })).toHaveDisplayValue('week 25 of 2026');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Period' }), 'week 24 of 2026');
    await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Slept badly: noisy neighbours');
    await user.click(screen.getByRole('button', { name: 'Save the note' }));
    await waitFor(() => expect(life.linkEntry).toHaveBeenCalledWith(7, '2026-06-08', 121));
    expect(life.createEntry).toHaveBeenCalledWith(expect.objectContaining({ text: 'Slept badly: noisy neighbours', date: '2026-06-15', diaryId: null }));
    expect(onReport).toHaveBeenCalledWith(null, 'Note saved on Sleep · week 24 of 2026.');

    life.createEntry.mockResolvedValue({ success: false, error: 'entrySaveFailed' });
    await user.click(await screen.findByRole('button', { name: 'Write a note' }));
    await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Again');
    await user.click(screen.getByRole('button', { name: 'Save the note' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(t('entrySaveFailed'));
  });

  it('says when the area has no notes yet and still lets the writer note a period of the area as a whole', async () => {
    const user = userEvent.setup();
    life.createEntry.mockResolvedValue({ success: true, entryId: 125 });
    life.linkAreaEntry.mockResolvedValue(ok(link({ id: 55, metricId: null, metricName: null, frequency: 'month', period: '2026-06' })));
    renderLife(<LifeNotesSection area={area({ diaryId: null })} metrics={[]} language="en" onReport={onReport} t={t} />);
    expect(await screen.findByText('No notes on this area’s values yet.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Write a note' }));
    expect(screen.queryByRole('combobox', { name: 'Metric' })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Period kind' })).toHaveDisplayValue('Monthly');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Period kind' }), 'year');
    await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Overall a steadier year');
    await user.click(screen.getByRole('button', { name: 'Save the note' }));
    await waitFor(() => expect(life.linkAreaEntry).toHaveBeenCalledWith(1, 'year', '2026', 125));
    expect(onReport).toHaveBeenCalledWith(null, 'Note saved on Health · 2026.');
  });

  it('links an area to a diary and tags, then shows their latest entries, more on request', async () => {
    const user = userEvent.setup();
    life.fetchDiaries.mockResolvedValue([{ id: 4, name: 'Health notes', icon: '🩺' }]);
    life.updateArea.mockResolvedValue(ok(area({ diaryId: 4, tags: ['sport', 'sleep'] })));
    const { unmount } = renderLife(<LifeAreaEntriesSection area={area()} language="en" onReport={onReport} t={t} />);

    expect(screen.getByText(/Link this area to a diary or to tags/)).toBeInTheDocument();
    expect(life.areaEntries).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Choose the diary and tags' }));
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Diary' }), '4');
    await user.type(screen.getByRole('textbox', { name: 'Tags' }), Array.from({ length: 11 }, (_, index) => `t${index}`).join(', '));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose at most 10 tags of up to 50 characters.');
    await user.clear(screen.getByRole('textbox', { name: 'Tags' }));
    await user.type(screen.getByRole('textbox', { name: 'Tags' }), 'sport, #sleep, sport');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(life.updateArea).toHaveBeenCalledWith(1, { diaryId: 4, tags: ['sport', 'sleep'] }));
    expect(onReport).toHaveBeenCalledWith(null, 'The area’s diary and tags are saved.');
    unmount();

    const entry = (id: number) => ({ id, date: '2026-06-02', title: id === 1 ? 'Long run' : null, excerpt: 'Ran to the lighthouse', tags: ['sport'], diaryId: 4 });
    life.areaEntries.mockResolvedValue(ok({ entries: [entry(1), entry(2)], hasMore: true }));
    renderLife(<LifeAreaEntriesSection area={area({ diaryId: 4, tags: ['sport'] })} language="en" onReport={onReport} t={t} />);
    expect(await screen.findByRole('link', { name: 'Long run' })).toHaveAttribute('href', '/journal?entry=1');
    expect(screen.getByRole('link', { name: 'June 2, 2026' })).toHaveAttribute('href', '/journal?entry=2');
    expect(await screen.findByText('Your entries from 🩺 Health notes, #sport.')).toBeInTheDocument();
    expect(life.areaEntries).toHaveBeenCalledWith(1, 10);
    await user.click(screen.getByRole('button', { name: 'Show more entries' }));
    await waitFor(() => expect(life.areaEntries).toHaveBeenLastCalledWith(1, 20));
  });

  it('says when the area’s entries cannot be read, or none match yet', async () => {
    life.areaEntries.mockResolvedValue(refused('lifeAreaEntriesFailed'));
    const { unmount } = renderLife(<LifeAreaEntriesSection area={area({ tags: ['sport'] })} language="en" onReport={onReport} t={t} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('The area’s entries could not be loaded.');
    unmount();
    life.areaEntries.mockResolvedValue(ok({ entries: [], hasMore: false }));
    renderLife(<LifeAreaEntriesSection area={area({ tags: ['sport'] })} language="en" onReport={onReport} t={t} />);
    expect(await screen.findByText('No entries in this diary or with these tags yet.')).toBeInTheDocument();
  });

  it('links an entry back to the values, area periods and log items it is about, only while Life tracking is on', async () => {
    const story = link({ id: 41, entryId: 99, metricId: null, metricName: null, frequency: null, period: null, logItemId: 120, logItemTitle: 'Lisbon', logId: 4, logName: 'Trips', areaId: 2, areaName: 'Travels' });
    const areaNote = link({ id: 42, entryId: 120, metricId: null, metricName: null, frequency: 'month', period: '2026-06', areaId: 1, areaName: 'Health' });
    life.entryLinks.mockResolvedValue(ok({ links: [link(), areaNote, story] }));
    const renderBadge = (enabled: boolean, lifeErp = true) => render(
      <QueryClientProvider client={createTestQueryClient()}>
        <FeatureFlagsContext.Provider value={{ lifeErp }}>
          <MemoryRouter>
            <LifeEntryLinksProvider enabled={enabled}>
              <LifeEntryLinksBadge entryId={120} isDark={false} language="en" t={t} />
              <LifeEntryLinksBadge entryId={99} isDark language="en" t={t} />
            </LifeEntryLinksProvider>
          </MemoryRouter>
        </FeatureFlagsContext.Provider>
      </QueryClientProvider>,
    );
    const { unmount } = renderBadge(true);
    const back = await screen.findByRole('link', { name: 'A note on Happiness · June 2026, in Life tracking’s Health' });
    expect(back).toHaveAttribute('href', '/life/1');
    const areaBack = screen.getByRole('link', { name: 'A note on Health · June 2026, in Life tracking’s Health' });
    expect(areaBack).toHaveAttribute('href', '/life/1');
    const about = screen.getByRole('link', { name: 'About Trips › Lisbon, in Life tracking’s Travels' });
    expect(about).toHaveAttribute('href', '/life/2');
    expect(within(about).getByText('Trips › Lisbon')).toHaveClass('privacy-text');
    expect(screen.getAllByRole('link')).toHaveLength(3);
    unmount();

    life.entryLinks.mockClear();
    renderBadge(false);
    renderBadge(true, false);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(life.entryLinks).not.toHaveBeenCalled();
  });
});
