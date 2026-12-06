import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import LocalDay from './LocalDay';

const zone = vi.hoisted(() => ({ current: 'Europe/Paris' }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../utils/timeZone')>(),
  writersTimeZone: () => zone.current,
}));

// 00:30 on 20 July in Paris (UTC+2), still 19 July on the UTC clock
const PAST_MIDNIGHT_IN_PARIS = '2026-07-19T22:30:00.000Z';

describe('LocalDay', () => {
  afterEach(() => {
    zone.current = 'Europe/Paris';
  });

  it.each([
    ['en', 'July 20, 2026'],
    ['fr', '20 juillet 2026'],
  ] as const)('writes a moment just past midnight in Paris as the Paris day, in %s', (language, written) => {
    render(<LocalDay instant={PAST_MIDNIGHT_IN_PARIS} language={language} />);

    const day = screen.getByText(written);
    expect(day.tagName).toBe('TIME');
    expect(day).toHaveAttribute('dateTime', '2026-07-20');
  });

  it.each([
    ['UTC', '2026-07-19', 'July 19, 2026'],
    // 11:30 on 19 July in Pago Pago (UTC-11)
    ['Pacific/Pago_Pago', '2026-07-19', 'July 19, 2026'],
    // 10:30 on 20 July in Tokyo (UTC+9)
    ['Asia/Tokyo', '2026-07-20', 'July 20, 2026'],
  ])('reads the day on the clock of a reader in %s', (timeZone, day, written) => {
    zone.current = timeZone;
    render(<LocalDay instant={PAST_MIDNIGHT_IN_PARIS} language="en" />);

    expect(screen.getByText(written)).toHaveAttribute('dateTime', day);
  });

  it('keeps an evening in Pago Pago on its own day, the UTC clock already on the next one', () => {
    zone.current = 'Pacific/Pago_Pago';
    // 21:00 on 31 December in Pago Pago, 08:00 on 1 January on the UTC clock
    render(<LocalDay instant="2027-01-01T08:00:00.000Z" language="fr" />);

    expect(screen.getByText('31 décembre 2026')).toHaveAttribute('dateTime', '2026-12-31');
  });
});
