import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeCheckIn, LifeEntryLink, LifeLog, LifeLogItem, LifeValue } from '../../services/api';
import LifeCheckInPage from './LifeCheckInPage';
import { counterSourcesText } from './lifeCounters';
import { linkSubject } from './lifeLinkSubject';
import LifeLogsSection from './LifeLogsSection';
import LifeMetricForm from './LifeMetricForm';
import { metricDraft, metricFields } from './lifeMetricDraft';
import LifeValuesSection from './LifeValuesSection';
import { area, lifeServiceMock, metric, ok, renderLife, t } from './life.test-helpers';
import { checkLifeValue, lifeCellKey } from './lifeValues';
import { takesWords } from './lifeCells';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const friends = metric({ id: 20, name: 'Friend events', type: 'counter', minValue: 0, maxValue: null, labels: [], checkIn: false, counterTags: ['friends'], counterPersonIds: [4], counterGroups: ['Family'] });
const happiness = metric({ id: 6, name: 'Happiness' });
const marie = { id: 4, name: 'Marie', handles: ['marie'], groups: ['Friends'], entryCount: 2, lastMentionedOn: null, dates: [], reachOutDays: null, lastContactOn: null, notes: null };
const value = (metricId: number, period: string, number: number | null, counted = false): LifeValue =>
  ({ metricId, period, value: number, text: null, notApplicable: false, counted });
const link = (changes: Partial<LifeEntryLink> = {}): LifeEntryLink => ({
  id: 31, entryId: 120, entryDate: '2026-03-04', entryTitle: 'A long walk', metricId: 6, metricName: 'Happiness', frequency: 'month', period: '2026-03',
  logItemId: null, logItemTitle: null, logId: null, logName: null, areaId: 1, areaName: 'Health', areaIcon: '🏃', ...changes,
});
let life: ReturnType<typeof lifeServiceMock>;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  life = lifeServiceMock();
  service.current = life;
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('counters', () => {
  it('reads a count as a whole number from zero, in a numeric cell', () => {
    const format = (number: number) => String(number);
    expect(takesWords(friends)).toBe(false);
    expect(checkLifeValue(friends, 3, format)).toBeNull();
    expect(checkLifeValue(friends, 1.5, format)).toEqual({ key: 'lifeValueCount' });
    expect(checkLifeValue(friends, -1, format)).toEqual({ key: 'lifeValueCount' });
  });

  it('drafts a counter with its tags, people and groups, never asked in the check-in, and needs one of them', () => {
    const fields = { ...metricFields(undefined, []), name: 'Friend events', type: 'counter' as const, counterTags: ' #friends, dinner ,friends', counterPersonIds: [4, 4], counterGroups: 'Family' };
    expect(metricDraft(fields)).toEqual({
      draft: expect.objectContaining({ type: 'counter', minValue: null, checkIn: false, counterTags: ['friends', 'dinner'], counterPersonIds: [4], counterGroups: ['Family'] }),
    });
    expect(metricDraft({ ...fields, counterTags: '', counterPersonIds: [], counterGroups: '' })).toEqual({ problem: { field: 'counter', key: 'lifeCounterSourcesInvalid' } });
    expect(metricDraft({ ...fields, counterGroups: 'a, b, c, d, e, f' })).toEqual({ problem: { field: 'counter', key: 'lifeCounterSourcesInvalid' } });
    expect(metricFields(friends, [])).toMatchObject({ counterTags: 'friends', counterPersonIds: [4], counterGroups: 'Family' });
  });

  it('says what a counter counts, by name', () => {
    expect(counterSourcesText(friends, [marie], t)).toBe('Counts your entries: tagged #friends · mentioning Marie · mentioning someone in Family.');
    expect(counterSourcesText({ ...friends, counterTags: [], counterGroups: [] }, [], t)).toBe('Counts nothing any more: choose a tag, a person or a group.');
    expect(counterSourcesText(happiness, [], t)).toBe('');
  });

  it('asks in the metric form what a counter counts, from the writer’s people, and says the check-in leaves it out', async () => {
    const user = userEvent.setup();
    life.list.mockResolvedValue(ok({ people: [marie], limit: 500 }));
    const onSubmit = vi.fn().mockResolvedValue(null);
    renderLife(<LifeMetricForm subAreas={[]} onSubmit={onSubmit} onCancel={vi.fn()} t={t} />);

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Friend events');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'counter');
    expect(screen.getByText('A counter counts itself: the check-in does not ask for it.')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Ask for it in the check-in' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose what the counter counts');
    expect(screen.getByRole('textbox', { name: 'Tags' })).toHaveFocus();

    await user.type(screen.getByRole('textbox', { name: 'Tags' }), 'friends');
    await user.click(await screen.findByRole('checkbox', { name: 'Marie' }));
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ type: 'counter', counterTags: ['friends'], counterPersonIds: [4], counterGroups: [], checkIn: false })));
  });
});

describe('the grids', () => {
  function renderGrid(values: LifeValue[]) {
    const onSave = vi.fn().mockResolvedValue(null);
    const onReport = vi.fn();
    renderLife(
      <LifeValuesSection area={area({ diaryId: 4 })} metrics={[happiness, friends]} values={new Map(values.map((each) => [lifeCellKey(each.metricId, each.period), each]))} language="en" onSave={onSave} onReport={onReport} t={t} />,
    );
    return { onSave, onReport };
  }

  it('shows a counter’s counted periods, not typed in, and takes a count by hand in the others', async () => {
    const user = userEvent.setup();
    const { onSave } = renderGrid([value(20, '2026-03', 2, true), value(20, '2026-01', 5)]);

    const table = screen.getByRole('table', { name: 'Friend events' });
    expect(within(table).getByText('Friend events, March 2026: 2, counted from your entries.')).toBeInTheDocument();
    expect(within(table).queryByRole('textbox', { name: 'Friend events, March 2026' })).not.toBeInTheDocument();
    expect(within(table).getByRole('textbox', { name: 'Friend events, January 2026' })).toHaveValue('5');
    expect(screen.getByText(/Counts your entries: tagged #friends/)).toBeInTheDocument();

    const april = within(table).getByRole('textbox', { name: 'Friend events, April 2026' });
    await user.type(april, '1.5');
    await user.tab();
    expect(await screen.findByText(/A count is a whole number from 0/)).toBeInTheDocument();
    await user.clear(april);
    await user.type(april, '3');
    await user.tab();
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(friends, '2026-04', { value: 3, text: null, notApplicable: false }));
    // The arrow keys pass over a counted cell to the next one typed in
    await user.click(within(table).getByRole('textbox', { name: 'Friend events, February 2026' }));
    await user.keyboard('{ArrowRight}');
    expect(within(table).getByRole('textbox', { name: 'Friend events, April 2026' })).toHaveFocus();
  });

  it('marks a cell with notes, lists them under the grid and writes one from the cell', async () => {
    const user = userEvent.setup();
    life.entryLinks.mockResolvedValue(ok({ links: [link()] }));
    life.createEntry.mockResolvedValue({ success: true, entryId: 121 });
    life.linkEntry.mockResolvedValue(ok(link({ id: 32, entryId: 121 })));
    const { onReport } = renderGrid([value(6, '2026-03', 4)]);

    const march = screen.getByRole('textbox', { name: 'Happiness, March 2026' });
    await waitFor(() => expect(march).toHaveAccessibleDescription(/Has notes\./));
    expect(march.closest('td')).toHaveClass('life-grid-noted');
    expect(screen.queryByRole('region', { name: /Notes on/ })).not.toBeInTheDocument();

    await user.click(march);
    const notes = screen.getByRole('region', { name: 'Notes on Happiness, March 2026' });
    expect(within(notes).getByRole('link', { name: 'A long walk' })).toHaveAttribute('href', '/journal?entry=120');
    await user.click(screen.getByRole('textbox', { name: 'Happiness, April 2026' }));
    const april = screen.getByRole('region', { name: 'Notes on Happiness, April 2026' });
    expect(within(april).getByText('No note on this value yet.')).toBeInTheDocument();
    await user.click(within(april).getByRole('button', { name: 'Write a note on Happiness, April 2026' }));
    await user.type(within(april).getByRole('textbox', { name: 'Note' }), 'A busy month');
    await user.click(within(april).getByRole('button', { name: 'Save the note' }));
    await waitFor(() => expect(life.linkEntry).toHaveBeenCalledWith(6, '2026-04', 121));
    expect(life.createEntry).toHaveBeenCalledWith(expect.objectContaining({ text: 'A busy month', date: '2026-06-15', visibility: 'private', diaryId: 4 }));
    expect(onReport).toHaveBeenCalledWith(null, 'Note saved on Happiness, April 2026.');
  });
});

describe('entries about log items', () => {
  const trips: LifeLog = { id: 4, areaId: 1, name: 'Trips', icon: '🧳', position: 0, archived: false, itemCount: 1, fields: [] };
  const lisbon: LifeLogItem = { id: 120, logId: 4, title: 'Lisbon', status: 'done', occurredOn: '2024-05-10', endedOn: null, repeatEvery: null, repeatUntil: null, tags: [], createdAt: '', updatedAt: '', values: [] };
  const story = link({ id: 40, entryId: 130, entryTitle: 'The trip', metricId: null, metricName: null, frequency: null, period: null, logItemId: 120, logItemTitle: 'Lisbon', logId: 4, logName: 'Trips' });

  it('names an item link by its log and item', () => {
    expect(linkSubject(story, 'en', t)).toBe('Trips › Lisbon');
    expect(linkSubject(link(), 'en', t)).toBe('Happiness · March 2026');
  });

  it('lists the entries about an item, writes one in the area’s diary and unlinks one', async () => {
    const user = userEvent.setup();
    const onReport = vi.fn();
    life.logs.mockResolvedValue(ok({ logs: [trips], limits: { logs: 20, fields: 30, items: 5000 } }));
    life.items.mockResolvedValue(ok({ items: [lisbon] }));
    life.entryLinks.mockResolvedValue(ok({ links: [story] }));
    life.createEntry.mockResolvedValue({ success: true, entryId: 131 });
    life.linkItemEntry.mockResolvedValue(ok({ ...story, id: 41, entryId: 131 }));
    life.unlinkEntry.mockResolvedValue(ok({ success: true }));
    life.itemEntries.mockResolvedValue(ok({
      entries: [
        { id: 130, date: '2024-05-10', title: 'The trip', excerpt: 'Already linked', tags: [], diaryId: 7 },
        { id: 132, date: '2024-05-10', title: 'Pastel de nata', excerpt: 'Coffee in Alfama', tags: ['travel'], diaryId: 7 },
      ],
      hasMore: false,
    }));
    renderLife(<LifeLogsSection areaId={1} diaryId={7} language="en" onReport={onReport} theme="dark" t={t} />, '/life/1');

    await user.click(await screen.findByRole('button', { name: 'Entries about Lisbon: 1' }));
    const notes = screen.getByRole('region', { name: 'Entries about Lisbon' });
    expect(within(notes).getByRole('link', { name: 'The trip' })).toHaveAttribute('href', '/journal?entry=130');
    expect(await within(notes).findByRole('link', { name: 'Pastel de nata' })).toHaveAttribute('href', '/journal?entry=132');
    expect(within(notes).getByText('Coffee in Alfama')).toHaveClass('privacy-text');
    expect(within(notes).queryByText('Already linked')).not.toBeInTheDocument();
    await user.click(within(notes).getByRole('button', { name: 'Write about it' }));
    await user.type(within(notes).getByRole('textbox', { name: 'Note' }), 'Tram 28 at dawn');
    await user.click(within(notes).getByRole('button', { name: 'Save the note' }));
    await waitFor(() => expect(life.linkItemEntry).toHaveBeenCalledWith(120, 131));
    expect(life.createEntry).toHaveBeenCalledWith(expect.objectContaining({ text: 'Tram 28 at dawn', diaryId: 7, visibility: 'private' }));
    expect(onReport).toHaveBeenCalledWith(null, 'Entry saved and linked to the item.');

    await user.click(within(notes).getByRole('button', { name: /Unlink this note from Trips › Lisbon/ }));
    await waitFor(() => expect(life.unlinkEntry).toHaveBeenCalledWith(40));
    await user.click(within(notes).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('region', { name: 'Entries about Lisbon' })).not.toBeInTheDocument();
  });
});

describe('the check-in', () => {
  const sleep = metric({ id: 7, name: 'Sleep', type: 'number', frequency: 'month', labels: [], minValue: null, maxValue: null, startsOn: '2026-01-01' });
  const checkInOf = (changes: Partial<LifeCheckIn> = {}): LifeCheckIn => ({ areas: [area()], metrics: [happiness, sleep], values: [], links: [], reflections: [], ...changes });

  beforeEach(() => {
    life.setValue.mockImplementation(async (metricId: number, period: string, input: object) => ok({ metricId, period, text: null, notApplicable: false, value: null, counted: false, ...input }));
  });

  it('offers earlier periods still empty and copies last period’s values into the empty fields', async () => {
    const user = userEvent.setup();
    life.checkIn.mockResolvedValue(ok(checkInOf({ values: [value(6, '2026-05', 4), value(6, '2026-02', 3)] })));
    renderLife(<LifeCheckInPage t={t} />, '/life/check-in');

    // Sleep started on 1 January: April back to January are still empty; Happiness from its first value, February
    const earlier = await screen.findByText('6 earlier periods still empty');
    await user.click(earlier);
    const details = earlier.closest('details') as HTMLElement;
    const fields = within(details).getAllByRole('textbox');
    expect(fields).toHaveLength(6);
    expect(fields[0]).toHaveAccessibleName(/Happiness.*April 2026/);
    expect(fields[5]).toHaveAccessibleName(/Sleep.*January 2026/);
    await user.type(within(details).getAllByRole('textbox')[0] as HTMLElement, '3{Enter}');
    await waitFor(() => expect(life.setValue).toHaveBeenCalledWith(6, '2026-04', { value: 3 }));

    await user.click(screen.getByRole('button', { name: 'Copy last period’s values into the empty fields of This month, June 2026' }));
    await waitFor(() => expect(life.setValue).toHaveBeenCalledWith(6, '2026-06', { value: 4 }));
    expect(await screen.findByText('1 value copied from last time: change it if needed.')).toBeInTheDocument();
  });

  it('writes a reflection from the Life check-in template, keeps it with today’s check-in, and lets it go', async () => {
    const user = userEvent.setup();
    const reflection = { id: 4, day: '2026-06-15', entryId: 140, entryDate: '2026-06-15', entryTitle: null };
    life.checkIn.mockResolvedValueOnce(ok(checkInOf())).mockResolvedValue(ok(checkInOf({ reflections: [reflection] })));
    life.createEntry.mockResolvedValue({ success: true, entryId: 140 });
    life.keepReflection.mockResolvedValue(ok(reflection));
    life.dropReflection.mockResolvedValue(ok({ success: true }));
    renderLife(<LifeCheckInPage t={t} />, '/life/check-in');

    await user.click(await screen.findByRole('button', { name: 'Write a reflection' }));
    const text = screen.getByRole('textbox', { name: 'Reflection' });
    expect((text as HTMLTextAreaElement).value).toContain('Rate each area from 1 to 10');
    await user.type(text, ' Calm.');
    await user.click(screen.getByRole('button', { name: 'Save the reflection' }));
    await waitFor(() => expect(life.keepReflection).toHaveBeenCalledWith('2026-06-15', 140));
    expect(life.createEntry).toHaveBeenCalledWith(expect.objectContaining({ tags: ['life', 'check-in'], format: 'markdown', visibility: 'private', date: '2026-06-15', diaryId: null }));
    expect(await screen.findByRole('link', { name: 'Entry of June 15, 2026' })).toHaveAttribute('href', '/journal?entry=140');

    await user.click(screen.getByRole('button', { name: /Unlink the reflection of June 15, 2026/ }));
    await waitFor(() => expect(life.dropReflection).toHaveBeenCalledWith(4));
  });
});
