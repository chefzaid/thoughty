import type { TransformFnParams } from 'class-transformer';

export const COLOR_PATTERN = /^#[0-9A-F]{6}$/;

/** Trimmed text; anything else stays as sent for the validator to refuse. */
export const trim = ({ value }: TransformFnParams): unknown => (typeof value === 'string' ? value.trim() : value);

/** Trimmed text, with an empty value read as none. */
export const optionalText = ({ value }: TransformFnParams): unknown => {
  if (typeof value !== 'string') return value;
  return value.trim() === '' ? null : value.trim();
};

/** A colour in capitals, with an empty value read as none. */
export const upperColor = ({ value }: TransformFnParams): unknown => {
  if (typeof value !== 'string') return value;
  return value.trim() === '' ? null : value.trim().toUpperCase();
};

/** Whether an optional property holds a value to validate (null clears it). */
export const isSet = (_dto: unknown, value: unknown): boolean => value !== null && value !== undefined;
