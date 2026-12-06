import { describe, expect, it } from 'vitest';

import { monthOf, periodOfWhen, readWhen } from './lifeImportWhen';

describe('lifeImportWhen', () => {
  it('reads a month by its name in English, French or Spanish, long or short, or by its number', () => {
    expect(['January', 'janv.', 'Enero', 'févr', 'sept.', 'Dic', '12', '03', 'august'].map(monthOf)).toEqual([1, 1, 1, 2, 9, 12, 12, 3, 8]);
    expect(['13', 'Total', '', 'x'].map(monthOf)).toEqual([null, null, null, null]);
  });

  it.each([
    ['2026', 'en', { precision: 'year', year: 2026 }],
    ['2026-03', 'en', { precision: 'month', year: 2026, month: 3 }],
    ['03/2026', 'fr', { precision: 'month', year: 2026, month: 3 }],
    ['2026/3/5', 'en', { precision: 'day', year: 2026, month: 3, day: 5 }],
    ['2026-03-05T08:00:00', 'en', { precision: 'day', year: 2026, month: 3, day: 5 }],
    ['2026-Q2', 'en', { precision: 'quarter', year: 2026, quarter: 2 }],
    ['T3 2026', 'fr', { precision: 'quarter', year: 2026, quarter: 3 }],
    ['05/03/2026', 'fr', { precision: 'day', year: 2026, month: 3, day: 5 }],
    ['05/03/2026', 'es', { precision: 'day', year: 2026, month: 3, day: 5 }],
    ['05/03/2026', 'en', { precision: 'day', year: 2026, month: 5, day: 3 }],
    ['05.03.2026', 'en', { precision: 'day', year: 2026, month: 3, day: 5 }],
    ['March 2026', 'en', { precision: 'month', year: 2026, month: 3 }],
    ['marzo de 2026', 'es', { precision: 'month', year: 2026, month: 3 }],
    ['févr.-2026', 'fr', { precision: 'month', year: 2026, month: 2 }],
    ['45658', 'en', { precision: 'day', year: 2025, month: 1, day: 1 }],
  ] as const)('reads %s (%s)', (text, language, when) => {
    expect(readWhen(text, language)).toEqual(when);
  });

  it('reads nothing else, nor a year outside 1900 to 2100 or a day that does not exist', () => {
    expect(['later', '1899', '2026-13', '2026-02-30', '31/02/2026', 'Q5 2026', 'Smarch 2026', '1850-01', '', '0'].map((text) => readWhen(text, 'en'))).toEqual(Array(10).fill(null));
    // Four digits are a year, never one of Excel's day numbers
    expect(readWhen('1462', 'en', true)).toBeNull();
    expect(readWhen('40000', 'en', true)).toEqual({ precision: 'day', year: 2013, month: 7, day: 7 });
  });

  it('turns a date into a metric’s period, when it is precise enough', () => {
    const day = { precision: 'day', year: 2026, month: 3, day: 5 } as const;
    expect(['day', 'week', 'month', 'quarter', 'year'].map((frequency) => periodOfWhen(frequency as never, day, 'monday'))).toEqual(['2026-03-05', '2026-03-02', '2026-03', '2026-Q1', '2026']);
    expect(periodOfWhen('week', day, 'sunday')).toBe('2026-03-01');
    expect(periodOfWhen('quarter', { precision: 'month', year: 2026, month: 8 }, 'monday')).toBe('2026-Q3');
    expect(periodOfWhen('year', { precision: 'quarter', year: 2026, quarter: 4 }, 'monday')).toBe('2026');
    expect(periodOfWhen('month', { precision: 'quarter', year: 2026, quarter: 4 }, 'monday')).toBeNull();
    expect(periodOfWhen('day', { precision: 'month', year: 2026, month: 3 }, 'monday')).toBeNull();
    expect(periodOfWhen('week', { precision: 'year', year: 2026 }, 'monday')).toBeNull();
  });
});
