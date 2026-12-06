import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeValue, LifeValueCellInput } from '../../services/api';
import LifeValuesSection from './LifeValuesSection';
import { area, lifeServiceMock, metric, ok, refused, renderLife, t } from './life.test-helpers';
import { lifeCellKey } from './lifeValues';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const mood = metric({ id: 6, name: 'Mood', labels: [] });
const score = metric({ id: 8, name: 'Score', type: 'formula', frequency: 'year', minValue: null, maxValue: null, labels: [], formula: '{7} * 2' });
const trips = metric({ id: 7, name: 'Trips', type: 'number', frequency: 'year', minValue: 0, maxValue: null, labels: [] });
const recorded: LifeValue[] = [
  { metricId: 6, period: '2026-01', value: 4, text: null, notApplicable: false, counted: false },
  { metricId: 6, period: '2026-02', value: 2, text: null, notApplicable: false, counted: false },
  { metricId: 7, period: '2024', value: 3, text: null, notApplicable: false, counted: false },
];
let life: ReturnType<typeof lifeServiceMock>;

/** The API's answer to a batch: each cell recorded, with what the test's values held before, but those a test refuses. */
function answer(refusedCodes: Record<string, string> = {}) {
  return async (cells: LifeValueCellInput[]) => {
    const refusedCells = cells.filter((cell) => refusedCodes[cell.period]);
    const saved = cells.filter((cell) => !refusedCodes[cell.period]).map((cell) => {
      const before = recorded.find((value) => value.metricId === cell.metricId && value.period === cell.period);
      const given = (cell.value ?? null) !== null || cell.text || cell.notApplicable;
      return {
        metricId: cell.metricId, period: cell.period,
        before: before ? { value: before.value, text: before.text, notApplicable: before.notApplicable } : null,
        after: given ? { value: cell.value ?? null, text: cell.text ?? null, notApplicable: cell.notApplicable === true } : null,
      };
    });
    return ok({ saved, refused: refusedCells.map((cell) => ({ metricId: cell.metricId, period: cell.period, code: refusedCodes[cell.period] })) });
  };
}

function renderSection() {
  life = lifeServiceMock();
  service.current = life;
  life.setValues.mockImplementation(answer());
  renderLife(<LifeValuesSection area={area()} metrics={[mood, trips, score]} values={new Map(recorded.map((value) => [lifeCellKey(value.metricId, value.period), value]))} language="en" onSave={vi.fn().mockResolvedValue(null)} onReport={vi.fn()} t={t} />);
}

const cell = (name: string) => screen.getByRole('textbox', { name });
const paste = (target: HTMLElement, text: string) => fireEvent.paste(target, { clipboardData: { getData: () => text } });
const sent = (call = 0) => (life.setValues.mock.calls[call]?.[0] as LifeValueCellInput[]).map((each) => [each.metricId, each.period, each.value ?? each.text ?? (each.notApplicable ? 'n/a' : null)]);

describe('Editing a block of cells', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('draws a block with Shift and the arrows, reads it out, copies it as tab-separated rows, and lets it go with Escape', () => {
    renderSection();
    expect(screen.getByText(/To work on several cells, hold Shift/)).toBeInTheDocument();
    const january = cell('Mood, January 2026');
    fireEvent.focus(january);
    fireEvent.keyDown(january, { key: 'ArrowRight', shiftKey: true });
    expect(cell('Mood, February 2026')).toHaveFocus();
    fireEvent.keyDown(cell('Mood, February 2026'), { key: 'ArrowDown', shiftKey: true });
    // 2026 is the last row: the block stays as it was
    expect(screen.getByText('2 cells selected, from Mood, January 2026 to Mood, February 2026.')).toBeInTheDocument();
    expect(document.querySelectorAll('td.life-grid-selected')).toHaveLength(2);

    const setData = vi.fn();
    fireEvent.copy(cell('Mood, February 2026'), { clipboardData: { setData } });
    expect(setData).toHaveBeenCalledWith('text/plain', '4\t2');
    expect(screen.getByText('2 cells copied.')).toBeInTheDocument();

    fireEvent.keyDown(cell('Mood, February 2026'), { key: 'Escape' });
    expect(document.querySelectorAll('td.life-grid-selected')).toHaveLength(0);
    // A single cell copies as the browser does
    const single = vi.fn();
    fireEvent.copy(cell('Mood, February 2026'), { clipboardData: { setData: single } });
    expect(single).not.toHaveBeenCalled();
  });

  it('pastes a block copied from a spreadsheet, says what it did and what was refused, and takes it back', async () => {
    renderSection();
    life.setValues.mockImplementationOnce(answer({ '2026-05': 'LIFE_VALUE_OUT_OF_RANGE' }));
    const february = cell('Mood, February 2026');
    fireEvent.focus(february);
    // One value typed is the cell's own: the browser pastes it
    expect(paste(february, '3')).toBe(true);
    expect(life.setValues).not.toHaveBeenCalled();

    expect(paste(february, '\t5\tlots\t1\r\n')).toBe(false);
    await screen.findByText('1 value pasted. 1 cell emptied. 2 refused:');
    expect(sent()).toEqual([[6, '2026-02', null], [6, '2026-03', 5], [6, '2026-05', 1]]);
    // The grid's own refusal, then the API's
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Mood, April 2026: Type a number, n/a when it does not apply, or leave it empty for no data.',
      'Mood, May 2026: This value is not one the metric takes.',
    ]);
    life.setValues.mockClear();

    fireEvent.click(screen.getByRole('button', { name: 'Undo the paste' }));
    await screen.findByText('2 values put back as they were.');
    expect(sent()).toEqual([[6, '2026-02', 2], [6, '2026-03', null]]);
    expect(screen.queryByRole('button', { name: 'Undo the paste' })).not.toBeInTheDocument();
  });

  it('fills down and right from the keyboard, skips cells worked out, and undoes with Ctrl+Z', async () => {
    renderSection();
    // Yearly grid: Trips then Score (a formula) in rows, 2024 to 2026 in columns
    const trips2024 = cell('Trips, 2024');
    fireEvent.focus(trips2024);
    fireEvent.keyDown(trips2024, { key: 'ArrowRight', shiftKey: true });
    // Left at its edge with Shift draws the block, as an arrow alone moves
    fireEvent.keyDown(cell('Trips, 2025'), { key: 'ArrowRight', shiftKey: true });
    fireEvent.keyDown(cell('Trips, 2026'), { key: 'r', ctrlKey: true });
    await screen.findByText('2 values filled in.');
    expect(sent()).toEqual([[7, '2025', 3], [7, '2026', 3]]);
    // Ctrl+Z in a cell with nothing typed takes the fill back
    fireEvent.keyDown(cell('Trips, 2026'), { key: 'z', ctrlKey: true });
    await screen.findByText('2 values put back as they were.');
    expect(sent(1)).toEqual([[7, '2025', null], [7, '2026', null]]);

    // A block over the formula's row: its cells are skipped
    fireEvent.focus(cell('Trips, 2024'));
    paste(cell('Trips, 2024'), '1\n2\n3\n');
    await screen.findByText('1 value pasted. 1 cell skipped: worked out, counted or outside its dates, it is not typed in. 1 value fell beyond the grid and was left out.');
  });

  it('says when there is nothing to fill from, and when the batch could not be sent', async () => {
    renderSection();
    fireEvent.focus(cell('Mood, January 2024'));
    fireEvent.click(screen.getByRole('button', { name: 'Fill right' }));
    expect(screen.getByText('Nothing to fill from: select the cells to copy and the ones below or to the right of them.')).toBeInTheDocument();
    life.setValues.mockResolvedValueOnce(refused('lifeValueSaveFailed'));
    // January 2025 is empty: filling January 2026 down from it empties it, but the request fails
    fireEvent.focus(cell('Mood, January 2026'));
    fireEvent.click(screen.getByRole('button', { name: 'Fill down' }));
    await waitFor(() => expect(life.setValues).toHaveBeenCalledWith([{ metricId: 6, period: '2026-01' }]));
    expect(await screen.findByText(`0 values filled in. ${t('lifeValueSaveFailed')}`)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Undo the fill' })).not.toBeInTheDocument();
  });

  it('draws a block with Shift and a click', async () => {
    renderSection();
    const january = cell('Mood, January 2025');
    fireEvent.focus(january);
    const march = cell('Mood, March 2025');
    fireEvent.mouseDown(march, { shiftKey: true });
    await act(async () => {
      march.focus();
    });
    expect(screen.getByText('3 cells selected, from Mood, January 2025 to Mood, March 2025.')).toBeInTheDocument();
    fireEvent.keyDown(march, { key: 'ArrowLeft' });
    expect(cell('Mood, February 2025')).toHaveFocus();
    expect(document.querySelectorAll('td.life-grid-selected')).toHaveLength(0);
  });
});
