import { describe, expect, it } from 'vitest';

import { formatFileSize, formatNumber, formatPercent, formatUsd } from './numberFormat';

// French groups digits with a narrow no-break space and puts a no-break space before "%" and "$US"
const NNBSP = ' ';
const NBSP = ' ';

describe('number formatting in the interface language', () => {
  it('groups digits as each language does, whatever the browser speaks', () => {
    expect(formatNumber(1500, 'en')).toBe('1,500');
    expect(formatNumber(1500, 'fr')).toBe(`1${NNBSP}500`);
    expect(formatNumber(2.5, 'fr')).toBe('2,5');
    // Spanish groups from five digits, with a dot
    expect(formatNumber(1500, 'es')).toBe('1500');
    expect(formatNumber(12500, 'es')).toBe('12.500');
    expect(formatNumber(2.5, 'es')).toBe('2,5');
  });

  it('writes AI costs in US dollars with two to four decimals', () => {
    expect(formatUsd(0.05, 'en')).toBe('$0.05');
    expect(formatUsd(0.005, 'en')).toBe('$0.005');
    expect(formatUsd(0.00123456, 'en')).toBe('$0.0012');
    expect(formatUsd(1234.5, 'en')).toBe('$1,234.50');
    expect(formatUsd(0.05, 'fr')).toBe(`0,05${NBSP}$US`);
    expect(formatUsd(1234.5, 'fr')).toBe(`1${NNBSP}234,50${NBSP}$US`);
    expect(formatUsd(0.05, 'es')).toBe(`0,05${NBSP}US$`);
  });

  it('writes a whole percentage with the language’s spacing', () => {
    expect(formatPercent(45, 'en')).toBe('45%');
    expect(formatPercent(45, 'fr')).toBe(`45${NBSP}%`);
    expect(formatPercent(150, 'en')).toBe('150%');
    expect(formatPercent(45, 'es')).toBe(`45${NBSP}%`);
  });

  it('writes file sizes in the language’s units, with one decimal past a kilobyte', () => {
    expect(formatFileSize(512, 'en')).toBe('512 B');
    expect(formatFileSize(2048, 'en')).toBe('2.0 KB');
    expect(formatFileSize(5 * 1024 * 1024 + 100_000, 'en')).toBe('5.1 MB');
    expect(formatFileSize(512, 'fr')).toBe('512 o');
    expect(formatFileSize(1536, 'fr')).toBe('1,5 Ko');
    expect(formatFileSize(2 * 1024 * 1024, 'fr')).toBe('2,0 Mo');
    expect(formatFileSize(512, 'es')).toBe('512 B');
    expect(formatFileSize(1536, 'es')).toBe('1,5 KB');
    expect(formatFileSize(2 * 1024 * 1024, 'es')).toBe('2,0 MB');
  });

  it('keeps one formatter per language, so English and French never mix', () => {
    expect(formatNumber(1500, 'fr')).toBe(`1${NNBSP}500`);
    expect(formatNumber(1500, 'en')).toBe('1,500');
  });
});
