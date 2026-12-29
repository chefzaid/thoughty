import { sha256Hex } from './hash.util';
import { addIsoDays, isoUtcDay } from './iso-date.util';
import { isSet, optionalText, trimText, upperColor } from '@/common/validation';

describe('common text, hash, and ISO date helpers', () => {
  it('trims strings and leaves non-strings untouched for strict validators', () => {
    expect(trimText({ value: '  hello  ' } as never)).toBe('hello');
    expect(trimText({ value: 42 } as never)).toBe(42);
    expect(optionalText({ value: '   ' } as never)).toBeNull();
    expect(optionalText({ value: ' note ' } as never)).toBe('note');
    expect(optionalText({ value: 123 } as never)).toBe(123);
    expect(upperColor({ value: ' #a1b2c3 ' } as never)).toBe('#A1B2C3');
    expect(upperColor({ value: '  ' } as never)).toBeNull();
    expect(upperColor({ value: false } as never)).toBe(false);
    expect(isSet({}, 'x')).toBe(true);
    expect(isSet({}, null)).toBe(false);
    expect(isSet({}, undefined)).toBe(false);
  });

  it('computes lowercase hex SHA-256 digests', () => {
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('formats UTC dates and shifts YYYY-MM-DD strings across month and leap-year boundaries', () => {
    expect(isoUtcDay(new Date('2026-05-14T23:59:59Z'))).toBe('2026-05-14');
    expect(addIsoDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addIsoDays('2024-03-01', -1)).toBe('2024-02-29');
    expect(addIsoDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});
