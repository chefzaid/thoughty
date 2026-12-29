import type { TransformFnParams } from 'class-transformer';

/** Trimmed text; non-strings stay untouched so validators refuse them. */
export const trimText = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Trimmed text with empty or whitespace-only strings normalized to `null`; non-strings stay untouched. */
export const optionalText = ({ value }: TransformFnParams): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

/** Uppercase hex color string with empty or whitespace-only strings normalized to `null`. */
export const upperColor = ({ value }: TransformFnParams): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed.toUpperCase();
};

/** `ValidateIf` predicate: whether an optional property holds a value to validate (`null` clears it). */
export const isSet = (_dto: unknown, value: unknown): boolean => value !== null && value !== undefined;
