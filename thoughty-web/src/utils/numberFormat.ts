import { getTranslation, type Language } from './translations';

/**
 * Numbers, costs, percentages and file sizes as the interface language writes them, never the browser's
 * ("1,500", "$0.05", "45%" and "1.5 KB" in English; "1 500", "0,05 $US", "45 %" and "1,5 Ko" in French).
 * Each formatter is built once per language and kind.
 */
const formatters = new Map<string, Intl.NumberFormat>();

function formatter(language: Language, kind: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${language}:${kind}`;
  let format = formatters.get(key);
  if (!format) {
    format = new Intl.NumberFormat(language, options);
    formatters.set(key, format);
  }
  return format;
}

/** A count or an amount with the language's digit grouping and decimal sign. */
export function formatNumber(value: number, language: Language): string {
  return formatter(language, 'number', {}).format(value);
}

/** An AI cost in US dollars, with two to four decimals ("$0.0012", "0,0012 $US"). */
export function formatUsd(value: number, language: Language): string {
  return formatter(language, 'usd', { style: 'currency', currency: 'USD', maximumFractionDigits: 4 }).format(value);
}

/** A whole percentage from 0 to 100, with the language's sign and spacing ("45%", "45 %"). */
export function formatPercent(percent: number, language: Language): string {
  return formatter(language, 'percent', { style: 'percent', maximumFractionDigits: 0 }).format(percent / 100);
}

/** A file size: bytes, then kilobytes and megabytes with one decimal, in the language's units ("1.5 KB", "1,5 Ko"). */
export function formatFileSize(bytes: number, language: Language): string {
  if (bytes < 1024) {
    return getTranslation(language, 'fileSizeBytes', { size: formatNumber(bytes, language) });
  }
  const megabytes = bytes >= 1024 * 1024;
  const size = formatter(language, 'size', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    .format(bytes / (megabytes ? 1024 * 1024 : 1024));
  return getTranslation(language, megabytes ? 'fileSizeMegabytes' : 'fileSizeKilobytes', { size });
}
