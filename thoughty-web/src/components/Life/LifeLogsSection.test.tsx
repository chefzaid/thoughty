import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeLog, LifeLogItem } from '../../services/api';
import { FeatureFlagsContext } from '../FeatureFlags/featureFlags';
import { QuietModeOn } from '../../test/quietMode';
import LifeLogsSection from './LifeLogsSection';
import { lifeServiceMock, ok, refused, renderLife, t } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const limits = { logs: 20, fields: 30, items: 5000 };
const trips = (overrides: Partial<LifeLog> = {}): LifeLog => ({
  id: 4, areaId: 1, name: 'Trips', icon: '🧳', position: 0, archived: false, itemCount: 2,
  fields: [
    { id: 31, logId: 4, name: 'Country', type: 'text', minValue: null, maxValue: null, unit: null, labels: [], position: 0 },
    { id: 32, logId: 4, name: 'Region', type: 'choice', minValue: null, maxValue: null, unit: null, labels: [{ value: 1, label: 'Europe' }, { value: 2, label: 'Asia' }], position: 1 },
    { id: 33, logId: 4, name: 'Expenses', type: 'money', minValue: 0, maxValue: null, unit: '€', labels: [], position: 2 },
    { id: 34, logId: 4, name: 'Photos', type: 'link', minValue: null, maxValue: null, unit: null, labels: [], position: 3 },
  ],
  ...overrides,
});
const item = (overrides: Partial<LifeLogItem>): LifeLogItem => ({
  id: 120, logId: 4, title: 'Lisbon', status: 'done', occurredOn: '2024-05-10', endedOn: '2024-05-14', repeatEvery: null, repeatUntil: null, tags: [], createdAt: '', updatedAt: '',
  values: [
    { fieldId: 31, value: null, text: 'Portugal', date: null },
    { fieldId: 32, value: 1, text: null, date: null },
    { fieldId: 33, value: 640.5, text: null, date: null },
    { fieldId: 34, value: null, text: 'https://photos.example.com/lisbon', date: null },
  ],
  ...overrides,
});
const japan = item({ id: 121, title: 'Japan', status: 'wishlist', occurredOn: null, endedOn: null, values: [{ fieldId: 32, value: 2, text: null, date: null }] });
let life: ReturnType<typeof lifeServiceMock>;

const renderLogs = () => renderLife(<LifeLogsSection diaryId={null} areaId={1} language="en" onReport={vi.fn()} theme="dark" t={t} />, '/life/1');

describe('LifeLogsSection', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2025-06-15T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    life.logs.mockResolvedValue(ok({ logs: [trips(), trips({ id: 5, name: 'Old trips', icon: null, archived: true, itemCount: 0, fields: [] })], limits }));
    life.items.mockResolvedValue(ok({ items: [item({}), japan] }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('opens the first log as a table, under the privacy blur, and as cards, narrowed and grouped', async () => {
    const user = userEvent.setup();
    renderLogs();

    expect(await screen.findByRole('button', { name: /Trips · 2 items/, pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Old trips · 0 items · archived/ })).toBeInTheDocument();
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Title', 'When', 'Status', 'Country', 'Region', 'Expenses', 'Photos', 'Actions']);
    const lisbon = within(table).getByRole('row', { name: /Lisbon/ });
    expect(within(lisbon).getByText('Lisbon')).toHaveClass('privacy-text');
    expect(lisbon).toHaveTextContent('May 10, 2024 – May 14, 2024');
    expect(lisbon).toHaveTextContent('640.50 €');
    expect(within(lisbon).getByRole('link', { name: 'photos.example.com' })).toHaveAttribute('rel', 'noopener noreferrer');
    expect(within(table).getByRole('row', { name: /Japan/ })).toHaveTextContent('Wishlist');

    await user.selectOptions(screen.getByLabelText('Show'), 'wishlist');
    expect(screen.queryByRole('row', { name: /Lisbon/ })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Show'), 'abandoned');
    expect(screen.getByText('No item has this status.')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Show'), 'all');
    await user.selectOptions(screen.getByLabelText('Group by'), 'Region');
    expect(screen.getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent)).toEqual(['Europe', 'Asia']);

    await user.click(screen.getByRole('button', { name: 'Cards', pressed: false }));
    const cards = screen.getAllByRole('listitem').filter((element) => element.classList.contains('life-log-card'));
    expect(cards.map((card) => within(card).getByText(/Lisbon|Japan/).textContent)).toEqual(['Lisbon', 'Japan']);
    expect(cards[0]).toHaveTextContent('CountryPortugal');
  });

  it('counts what happened by month and year, or sums an amount', async () => {
    const user = userEvent.setup();
    renderLogs();
    await user.click(await screen.findByRole('button', { name: 'By month' }));

    const matrix = await screen.findByRole('table', { name: 'Trips by month and year' });
    expect(within(matrix).getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['2025', '2024', 'Total', 'Average a year']);
    expect(within(within(matrix).getByRole('row', { name: /^2024/ })).getAllByRole('cell').at(4)).toHaveTextContent('1');
    await user.selectOptions(screen.getByLabelText('Count'), 'Total of Expenses');
    expect(screen.getByRole('table', { name: 'Trips: Expenses by month and year' })).toHaveTextContent('640.50 €');
    expect(screen.getByRole('table')).toHaveClass('privacy-text');
  });

  it('adds an item with its fields checked first, and changes and deletes one', async () => {
    const user = userEvent.setup();
    life.createItem.mockResolvedValue(ok(item({ id: 122, title: 'Porto' })));
    life.updateItem.mockResolvedValue(ok(item({})));
    life.deleteItem.mockResolvedValue(ok({ success: true }));
    renderLogs();

    await user.click(await screen.findByRole('button', { name: 'Add an item' }));
    const form = screen.getByRole('group', { name: 'Add to Trips' });
    await user.click(within(form).getByRole('button', { name: 'Add the item' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Give the item a title.');
    await user.type(within(form).getByLabelText('Title'), 'Porto');
    await user.type(within(form).getByLabelText('Expenses (€)'), '-2');
    await user.click(within(form).getByRole('button', { name: 'Add the item' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Expenses: Type 0 or more.');
    expect(within(form).getByLabelText('Expenses (€)')).toHaveAttribute('aria-invalid', 'true');
    await user.clear(within(form).getByLabelText('Expenses (€)'));
    await user.type(within(form).getByLabelText('Expenses (€)'), '320,5');
    await user.selectOptions(within(form).getByLabelText('Region'), 'Europe');
    await user.type(within(form).getByLabelText('Photos'), 'photos');
    await user.click(within(form).getByRole('button', { name: 'Add the item' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Photos: A link starts with http:// or https://.');
    await user.clear(within(form).getByLabelText('Photos'));
    await user.type(within(form).getByLabelText('Last day, if it lasted'), '2024-06-01');
    await user.click(within(form).getByRole('button', { name: 'Add the item' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('The last day needs a first day, and comes after it.');
    await user.type(within(form).getByLabelText('Day it happened or began'), '2024-05-28');
    await user.click(within(form).getByRole('button', { name: 'Add the item' }));
    await waitFor(() => expect(life.createItem).toHaveBeenCalledWith(4, {
      title: 'Porto', status: 'done', occurredOn: '2024-05-28', endedOn: '2024-06-01', repeatEvery: null, repeatUntil: null, tags: [],
      values: [{ fieldId: 32, value: 1 }, { fieldId: 33, value: 320.5 }],
    }));
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Add to Trips' })).not.toBeInTheDocument());

    // An edit clears what was emptied
    await user.click(screen.getByRole('button', { name: 'Edit Lisbon' }));
    const edit = screen.getByRole('group', { name: 'Change Lisbon' });
    expect(within(edit).getByLabelText('Expenses (€)')).toHaveValue('640.5');
    await user.clear(within(edit).getByLabelText('Country'));
    await user.click(within(edit).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(life.updateItem).toHaveBeenCalledWith(120, expect.objectContaining({
      values: [{ fieldId: 31, value: null }, { fieldId: 32, value: 1 }, { fieldId: 33, value: 640.5 }, { fieldId: 34, text: 'https://photos.example.com/lisbon' }],
    })));

    await user.click(screen.getByRole('button', { name: 'Delete Japan' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(life.deleteItem).toHaveBeenCalledWith(121));
  });

  it('adds a log, then its fields in its settings, and says why a save failed', async () => {
    const user = userEvent.setup();
    life.logs.mockResolvedValue(ok({ logs: [], limits }));
    life.createLog.mockResolvedValueOnce(refused('apiError_LIFE_LOG_NAME_TAKEN')).mockResolvedValue(ok(trips({ id: 9, name: 'Books', fields: [], itemCount: 0 })));
    life.createField.mockResolvedValue(ok(trips().fields[0]));
    renderLogs();

    expect(await screen.findByText(/No log yet/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'New log' }));
    await user.click(screen.getByRole('button', { name: 'Add the log' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Give the log a name.');
    await user.type(screen.getByLabelText('Name'), 'Books');
    await user.click(screen.getByRole('button', { name: 'Add the log' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This area already has a log with this name.');
    life.logs.mockResolvedValue(ok({ logs: [trips({ id: 9, name: 'Books', icon: null, fields: [], itemCount: 0 })], limits }));
    life.items.mockResolvedValue(ok({ items: [] }));
    await user.click(screen.getByRole('button', { name: 'Add the log' }));
    expect(await screen.findByRole('heading', { level: 3, name: /Books/ })).toBeInTheDocument();
    expect(life.createLog).toHaveBeenLastCalledWith(1, { name: 'Books', icon: null });
    expect(screen.getByText('Nothing in this log yet.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    const fieldForm = screen.getByRole('group', { name: 'Add a field' });
    await user.type(within(fieldForm).getByLabelText('Field name'), 'Format');
    await user.selectOptions(within(fieldForm).getByLabelText('Type'), 'choice');
    await user.click(within(fieldForm).getByRole('button', { name: 'Add the field' }));
    expect(within(fieldForm).getByRole('alert')).toHaveTextContent(/option/i);
    await user.type(within(fieldForm).getByLabelText('Option 1'), 'Paper');
    await user.type(within(fieldForm).getByLabelText('Option 2'), 'Audio');
    await user.click(within(fieldForm).getByRole('button', { name: 'Add the field' }));
    await waitFor(() => expect(life.createField).toHaveBeenCalledWith(9, {
      name: 'Format', type: 'choice', minValue: null, maxValue: null, unit: null, labels: [{ value: 1, label: 'Paper' }, { value: 2, label: 'Audio' }],
    }));
  });

  it('keeps an archived log’s items as they are, restores and deletes a log, and leaves counts out in quiet mode', async () => {
    const user = userEvent.setup();
    life.updateLog.mockResolvedValue(ok(trips()));
    life.deleteLog.mockResolvedValue(ok({ success: true }));
    renderLife(<QuietModeOn><LifeLogsSection diaryId={null} areaId={1} language="en" onReport={vi.fn()} theme="dark" t={t} /></QuietModeOn>, '/life/1');

    await user.click(await screen.findByRole('button', { name: /Old trips/ }));
    expect(screen.queryByText(/· \d+ items?/)).not.toBeInTheDocument();
    expect(screen.getByText(/This log is archived/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add an item' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Restore' }));
    expect(life.updateLog).toHaveBeenCalledWith(5, { archived: false });
    await user.click(screen.getByRole('button', { name: 'Delete Old trips' }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent('The log is deleted for good.');
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(life.deleteLog).toHaveBeenCalledWith(5));
  });

  it('suggests tags for a log item with Auto Tag, shows refusals, and hides Auto Tag when AI is off', async () => {
    const user = userEvent.setup();
    life.fetchTagUsage.mockResolvedValue([{ tag: 'travel', count: 3 }, { tag: 'food', count: 1 }]);
    life.suggestTags
      .mockResolvedValueOnce({ data: ['travel', 'portugal'], refusal: null })
      .mockResolvedValueOnce({ data: null, refusal: 'apiError_DIARY_AI_OFF' });
    life.createItem.mockResolvedValue(ok(item({ id: 123, title: 'Faro', tags: ['travel', 'portugal'] })));
    const { unmount } = renderLife(<LifeLogsSection diaryId={7} areaId={1} language="en" onReport={vi.fn()} theme="dark" t={t} />, '/life/1');

    await user.click(await screen.findByRole('button', { name: 'Add an item' }));
    const form = screen.getByRole('group', { name: 'Add to Trips' });
    const autoTag = within(form).getByRole('button', { name: 'Auto Tag' });
    expect(autoTag).toBeDisabled();
    await user.type(within(form).getByLabelText('Title'), 'Faro');
    await user.type(within(form).getByLabelText('Country'), 'Portugal');
    expect(autoTag).toBeEnabled();
    await user.click(autoTag);

    await waitFor(() => expect(life.suggestTags).toHaveBeenCalledWith(
      'Trips: Faro\nCountry: Portugal',
      ['travel', 'food'],
      5,
      7,
    ));
    expect(await within(form).findByText('2 suggested tags added.')).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Add the item' }));
    await waitFor(() => expect(life.createItem).toHaveBeenCalledWith(4, expect.objectContaining({
      title: 'Faro',
      tags: ['travel', 'portugal'],
    })));

    // Refusals show in the form's alert
    await user.click(screen.getByRole('button', { name: 'Add an item' }));
    const secondForm = screen.getByRole('group', { name: 'Add to Trips' });
    await user.type(within(secondForm).getByLabelText('Title'), 'Coimbra');
    await user.click(within(secondForm).getByRole('button', { name: 'Auto Tag' }));
    expect(await within(secondForm).findByRole('alert')).toHaveTextContent(t('apiError_DIARY_AI_OFF'));
    unmount();

    // Hidden when the AI feature flag is off
    renderLife(
      <FeatureFlagsContext.Provider value={{ ai: false }}>
        <LifeLogsSection diaryId={null} areaId={1} language="en" onReport={vi.fn()} theme="dark" t={t} />
      </FeatureFlagsContext.Provider>,
      '/life/1',
    );
    await user.click(await screen.findByRole('button', { name: 'Add an item' }));
    expect(screen.queryByRole('button', { name: 'Auto Tag' })).not.toBeInTheDocument();
  });

  it('saves, restores and removes named views on a log', async () => {
    localStorage.clear();
    const user = userEvent.setup();
    renderLogs();

    await screen.findByRole('table');
    await user.selectOptions(screen.getByLabelText('Show'), 'wishlist');
    await user.click(screen.getByRole('button', { name: 'Cards', pressed: false }));
    await user.click(screen.getByRole('button', { name: 'Save view' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Give this view a name.');

    await user.type(screen.getByLabelText('View name'), 'Wishlist cards{Enter}');
    const chip = screen.getByRole('button', { name: 'Wishlist cards', pressed: true });
    expect(chip).toBeInTheDocument();

    // Change back to table + all items, then click the saved view to restore wishlist cards
    await user.click(screen.getByRole('button', { name: 'Table', pressed: false }));
    await user.selectOptions(screen.getByLabelText('Show'), 'all');
    expect(screen.getByRole('button', { name: 'Wishlist cards', pressed: false })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Wishlist cards' }));
    expect(screen.getByRole('button', { name: 'Cards', pressed: true })).toBeInTheDocument();
    expect(screen.getByLabelText('Show')).toHaveValue('wishlist');

    // Remove the saved view
    await user.click(screen.getByRole('button', { name: 'Remove saved view Wishlist cards' }));
    expect(screen.queryByRole('button', { name: 'Wishlist cards' })).not.toBeInTheDocument();
  });

  it('supports duration, frequency and trend fields in logs (defining, entering, displaying and filtering)', async () => {
    localStorage.clear();
    const user = userEvent.setup();
    const sessions = trips({
      id: 10,
      name: 'Sessions',
      itemCount: 1,
      fields: [
        { id: 41, logId: 10, name: 'Length', type: 'duration', minValue: 0, maxValue: null, unit: 'hours', labels: [], position: 0 },
        { id: 42, logId: 10, name: 'Pace', type: 'frequency', minValue: 0, maxValue: 4, unit: null, labels: [], position: 1 },
        { id: 43, logId: 10, name: 'Feeling', type: 'trend', minValue: -2, maxValue: 2, unit: null, labels: [], position: 2 },
      ],
    });
    life.logs.mockResolvedValue(ok({ logs: [sessions], limits }));
    life.items.mockResolvedValue(ok({
      items: [
        item({
          id: 201,
          logId: 10,
          title: 'Morning run',
          values: [
            { fieldId: 41, value: 1.5, text: null, date: null },
            { fieldId: 42, value: 3, text: null, date: null },
            { fieldId: 43, value: 1, text: null, date: null },
          ],
        }),
      ],
    }));
    life.createItem.mockResolvedValue(ok(item({ id: 202, logId: 10, title: 'Tempo run' })));
    life.createField.mockResolvedValue(ok(sessions.fields[0]));
    renderLogs();

    const row = await screen.findByRole('row', { name: /Morning run/ });
    expect(row).toHaveTextContent('1:30');
    expect(row).toHaveTextContent('Often');
    expect(row).toHaveTextContent('+ · Better');

    // Add a new item using 1:15 duration, frequency and trend selects
    await user.click(screen.getByRole('button', { name: 'Add an item' }));
    const form = screen.getByRole('group', { name: 'Add to Sessions' });
    await user.type(within(form).getByLabelText('Title'), 'Tempo run');
    await user.type(within(form).getByLabelText('Length (Hours)'), '1:15');
    await user.selectOptions(within(form).getByLabelText('Pace'), '4');
    await user.selectOptions(within(form).getByLabelText('Feeling'), '-1');
    await user.click(within(form).getByRole('button', { name: 'Add the item' }));
    await waitFor(() => expect(life.createItem).toHaveBeenCalledWith(10, expect.objectContaining({
      title: 'Tempo run',
      values: [
        { fieldId: 41, value: 1.25 },
        { fieldId: 42, value: 4 },
        { fieldId: 43, value: -1 },
      ],
    })));

    // Define a new duration field in Settings
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(screen.getByRole('button', { name: 'Add a field' }));
    const fieldForm = screen.getByRole('group', { name: 'Add a field' });
    await user.type(within(fieldForm).getByLabelText('Field name'), 'Warm-up');
    await user.selectOptions(within(fieldForm).getByLabelText('Type'), 'duration');
    await user.selectOptions(within(fieldForm).getByLabelText('Counted in'), 'minutes');
    await user.click(within(fieldForm).getByRole('button', { name: 'Add the field' }));
    await waitFor(() => expect(life.createField).toHaveBeenCalledWith(10, {
      name: 'Warm-up',
      type: 'duration',
      minValue: 0,
      maxValue: null,
      unit: 'minutes',
      labels: [],
    }));
  });
});
