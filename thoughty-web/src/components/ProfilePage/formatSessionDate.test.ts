import { describe, expect, it } from 'vitest';

import { formatSessionDate } from './formatSessionDate';

describe('formatSessionDate', () => {
  it('writes the moment in the app language, medium date and short time', () => {
    const moment = '2026-06-21T10:00:00.000Z';
    expect(formatSessionDate(moment, 'en')).toMatch(/^Jun 21, 2026, \d{1,2}:\d{2}\s[AP]M$/);
    expect(formatSessionDate(moment, 'fr')).toMatch(/^21 juin 2026, \d{2}:\d{2}$/);
  });

  it('gives an unreadable value back as it came', () => {
    expect(formatSessionDate('not a date', 'fr')).toBe('not a date');
  });
});
