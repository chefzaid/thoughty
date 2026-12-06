import { describe, expect, it } from 'vitest';

import { guessLayout, readSheet, sheetColumns } from './lifeImportRead';

const columns = { date: 0, name: 1, value: 2 };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

describe('lifeImportRead', () => {
  it('reads year × month grids under their names, their years down the column before the months', () => {
    const rows = [
      ['Mood'],
      ['Year', ...MONTHS, 'Average'],
      ['2025', '3', '', '4', ...Array(9).fill(''), '3.5'],
      ['2026', '5'],
      ['Total'],
      ['', 'Sleep', ...MONTHS],
      ['', '2024', '7'],
      ['Notes', ...MONTHS],
    ];
    const reading = readSheet(rows, 'grid', columns, 'en');
    expect(reading.sources).toEqual([
      { key: 'grid:1', label: 'Mood', where: 'A2' },
      { key: 'grid:5', label: 'Sleep', where: 'B6' },
      { key: 'grid:7', label: 'Notes', where: 'A8' },
    ]);
    expect(reading.cells).toEqual([
      { ref: 'B3', source: 'grid:1', when: { precision: 'month', year: 2025, month: 1 }, text: '3' },
      { ref: 'D3', source: 'grid:1', when: { precision: 'month', year: 2025, month: 3 }, text: '4' },
      { ref: 'B4', source: 'grid:1', when: { precision: 'month', year: 2026, month: 1 }, text: '5' },
      { ref: 'C7', source: 'grid:5', when: { precision: 'month', year: 2024, month: 1 }, text: '7' },
    ]);
  });

  it('reads a row per date, each other column a metric under its header, or by its letter without one', () => {
    const rows = [['Date', 'Mood', '', 'Weight'], ['2025-01-05', '4', '', ''], ['later', '3', '', '70']];
    expect(readSheet(rows, 'rows', columns, 'en')).toEqual({
      sources: [{ key: 'col:1', label: 'Mood', where: 'B' }, { key: 'col:3', label: 'Weight', where: 'D' }],
      cells: [
        { ref: 'B2', source: 'col:1', when: { precision: 'day', year: 2025, month: 1, day: 5 }, text: '4' },
        { ref: 'B3', source: 'col:1', when: null, text: '3' },
        { ref: 'D3', source: 'col:3', when: null, text: '70' },
      ],
    });
    const headless = readSheet([['2025', '4', '5']], 'rows', { ...columns, date: 0 }, 'en');
    expect(headless.sources).toEqual([{ key: 'col:1', label: '', where: 'B' }, { key: 'col:2', label: '', where: 'C' }]);
    expect(headless.cells.map((cell) => cell.ref)).toEqual(['B1', 'C1']);
  });

  it('reads a value per row, each name once whatever its case, leaving out rows without a name or a value', () => {
    const rows = [['date', 'metric', 'value'], ['2025-03', 'Mood', '4'], ['2025-04', 'mood', '5'], ['2025-04', '', '1'], ['2025-05', 'Sleep', '']];
    expect(readSheet(rows, 'long', columns, 'en')).toEqual({
      sources: [{ key: 'name:mood', label: 'Mood', where: 'B2' }],
      cells: [
        { ref: 'C2', source: 'name:mood', when: { precision: 'month', year: 2025, month: 3 }, text: '4' },
        { ref: 'C3', source: 'name:mood', when: { precision: 'month', year: 2025, month: 4 }, text: '5' },
      ],
    });
  });

  it('guesses the layout: grids by their months, a value per row by names repeating, otherwise a row per date', () => {
    expect(guessLayout([['Year', ...MONTHS], ['2025', '1']], 'en').layout).toBe('grid');
    expect(guessLayout([['date', 'metric', 'value'], ['2025', 'Mood', '4'], ['2026', 'Mood', '5']], 'en').layout).toBe('long');
    expect(guessLayout([['2025', 'Mood', '4'], ['2026', 'Mood', '5'], ['2027', 'Sleep', '5']], 'en').layout).toBe('long');
    expect(guessLayout([['date', 'Mood', 'Sleep'], ['2025', '4', '7'], ['2026', '4', '8']], 'en').layout).toBe('rows');
    expect(guessLayout([['date', 'Mood'], ['2025', 'Calm'], ['2026', 'Busy']], 'en').layout).toBe('rows');
    expect(guessLayout([], 'en')).toEqual({ layout: 'rows', columns });
  });

  it('names the columns by their letter and header', () => {
    expect(sheetColumns([['Date', 'Mood'], ['', '', 'x']])).toEqual([{ col: 0, label: 'A · Date' }, { col: 1, label: 'B · Mood' }, { col: 2, label: 'C' }]);
  });
});
