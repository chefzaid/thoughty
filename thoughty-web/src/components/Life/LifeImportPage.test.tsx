import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeValueCellInput } from '../../services/api';
import { nodeBlobClass } from '../../test/nodeBlob';
import * as downloadFile from '../../utils/downloadFile';
import LifeImportPage from './LifeImportPage';
import { area, lifeServiceMock, metric, ok, refused, renderLife, t, valuesOf } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const health = area({ id: 1, name: 'Health' });
const work = area({ id: 2, name: 'Work' });
const mood = metric({ id: 6, name: 'Mood', labels: [] });
const stress = metric({ id: 9, areaId: 2, name: 'Mood', labels: [] });
const steps = metric({ id: 7, name: 'Steps', type: 'number', frequency: 'day', minValue: 0, maxValue: null, labels: [] });
const score = metric({ id: 8, name: 'Score', type: 'formula', frequency: 'month', minValue: null, maxValue: null, labels: [] });
let life: ReturnType<typeof lifeServiceMock>;

let NodeBlob: typeof Blob;
beforeAll(async () => {
  NodeBlob = await nodeBlobClass();
});

/** Chooses a file, as the browser gives it (jsdom's files cannot be read as text, Node's can). */
const choose = (name: string, content: string) => {
  const file = Object.assign(new NodeBlob([content], { type: name.endsWith('.csv') ? 'text/csv' : '' }), { name });
  fireEvent.change(screen.getByLabelText('Spreadsheet file'), { target: { files: [file] } });
};
const sent = (call = 0) => (life.setValues.mock.calls[call]?.[0] as LifeValueCellInput[]).map((cell) => [cell.metricId, cell.period, cell.value ?? (cell.notApplicable ? 'n/a' : null)]);

describe('LifeImportPage', () => {
  beforeEach(() => {
    life = lifeServiceMock();
    service.current = life;
    life.areas.mockResolvedValue(ok({ areas: [health, work], limit: 50 }));
    life.inputs.mockResolvedValue(ok({ metrics: [mood, steps, score, metric({ id: 10, name: 'Old', archived: true }), stress], logs: [] }));
    life.values.mockResolvedValue(valuesOf([{ metricId: 6, period: '2025-01', value: 4, text: null, notApplicable: false, counted: false }]));
    life.setValues.mockImplementation(async (cells: LifeValueCellInput[]) => ok({
      saved: cells.map((cell) => ({ metricId: cell.metricId, period: cell.period, before: null, after: { value: cell.value ?? null, text: null, notApplicable: cell.notApplicable === true } })),
      refused: [],
    }));
  });

  afterEach(() => vi.clearAllMocks());

  it('reads a CSV file of grids, matches them by name (with the area when two metrics share it), and imports and undoes it', async () => {
    renderLife(<LifeImportPage t={t} />, '/life/import');
    expect(await screen.findByRole('heading', { level: 1, name: 'Import from a spreadsheet' })).toBeInTheDocument();
    await screen.findByLabelText('Spreadsheet file');
    choose('history.csv', 'Health › Mood\nYear,Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec\n2025,3,5,n/a\n\nSteps,Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec\n2025,100\n');
    expect(await screen.findByText('history.csv is read.')).toBeInTheDocument();
    const mapping = screen.getByRole('combobox', { name: 'Health › Mood (A2)' });
    await waitFor(() => expect(mapping).toHaveValue('6'));
    // A grid goes only into a monthly metric: Steps is daily, a formula and an archived metric are never offered
    const stepsGrid = screen.getByRole('combobox', { name: 'Steps (A5)' });
    expect(stepsGrid).toHaveValue('');
    expect(within(stepsGrid).getAllByRole('option').map((option) => option.textContent)).toEqual(['Leave out', 'Mood', 'Mood']);
    expect(screen.getByRole('table', { name: 'The first rows of history' })).toBeInTheDocument();
    await screen.findByText('2 new values · 1 period keeps the value it holds · 1 left out');

    fireEvent.click(screen.getByRole('checkbox', { name: 'Replace values already recorded' }));
    fireEvent.click(screen.getByRole('button', { name: 'Import 3 values' }));
    expect(await screen.findByText('3 values imported.')).toBeInTheDocument();
    expect(sent()).toEqual([[6, '2025-01', 3], [6, '2025-02', 5], [6, '2025-03', 'n/a']]);

    fireEvent.click(screen.getByRole('button', { name: 'Undo the import' }));
    expect(await screen.findByText('3 values put back as they were.')).toBeInTheDocument();
    expect(life.setValues.mock.calls[1]?.[0]).toEqual([{ metricId: 6, period: '2025-01' }, { metricId: 6, period: '2025-02' }, { metricId: 6, period: '2025-03' }]);
    expect(screen.queryByRole('button', { name: 'Undo the import' })).not.toBeInTheDocument();
  });

  it('switches to a row per date with its date column, matches a column by hand, and lists what the API refused', async () => {
    life.setValues.mockResolvedValueOnce(ok({ saved: [], refused: [{ metricId: 7, period: '2025-01-02', code: 'LIFE_METRIC_ARCHIVED' }] }));
    renderLife(<LifeImportPage t={t} />, '/life/import');
    await screen.findByLabelText('Spreadsheet file');
    choose('steps.csv', 'Walked,Day\n1200,2025-01-02\n');
    await screen.findByText('steps.csv is read.');
    fireEvent.click(screen.getByRole('radio', { name: 'A row per date' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Dates in column' }), { target: { value: '1' } });
    const walked = await screen.findByRole('combobox', { name: 'Walked (A)' });
    fireEvent.change(walked, { target: { value: '7' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Import 1 value' }));
    expect(await screen.findByText('0 values imported. 1 refused:')).toBeInTheDocument();
    expect(screen.getByText('Steps, January 2, 2025: This metric is archived. Restore it to change its values.')).toBeInTheDocument();
  });

  it('says why a file cannot be read, and what is found in another layout', async () => {
    renderLife(<LifeImportPage t={t} />, '/life/import');
    await screen.findByLabelText('Spreadsheet file');
    choose('book.ods', 'x');
    expect(await screen.findByRole('alert')).toHaveTextContent('This file is not a CSV or Excel (.xlsx) file.');
    choose('empty.csv', '');
    expect(await screen.findByText('This file holds no values.')).toBeInTheDocument();
    choose('notes.csv', 'a,b\n1,2\n');
    await screen.findByText('notes.csv is read.');
    fireEvent.click(screen.getByRole('radio', { name: 'Year × month grids' }));
    expect(screen.getByText('No grid found: a grid has the twelve months in a row, after a column of years.')).toBeInTheDocument();
    expect(screen.getByText('Nothing to import yet: choose a metric for a grid, a column or a name.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'A value per row' }));
    expect(screen.getByRole('combobox', { name: 'Metric names in column' })).toBeInTheDocument();
    expect(screen.getByText('Nothing to import in this layout: choose another one, or other columns.')).toBeInTheDocument();
  });

  it('offers to try again when the metrics cannot be read', async () => {
    life.inputs.mockResolvedValue(refused('lifeLoadFailed'));
    renderLife(<LifeImportPage t={t} />, '/life/import');
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(life.inputs).toHaveBeenCalledTimes(2));
  });

  it('downloads starter CSV templates for finances, subscriptions, health and mood tracking', async () => {
    const downloadSpy = vi.spyOn(downloadFile, 'downloadBlob').mockImplementation(() => undefined);
    renderLife(<LifeImportPage t={t} />, '/life/import');
    expect(await screen.findByRole('heading', { level: 2, name: 'CSV templates' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Finances (CSV)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mood tracking (CSV)' }));
    expect(downloadSpy).toHaveBeenCalledTimes(2);
    expect(downloadSpy.mock.calls[0]?.[1]).toBe('thoughty-import-finances.csv');
    expect(downloadSpy.mock.calls[1]?.[1]).toBe('thoughty-import-mood.csv');
    expect(screen.getByText('thoughty-import-mood.csv downloaded.')).toBeInTheDocument();
  });
});
