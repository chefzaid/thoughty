import { describe, expect, it } from 'vitest';

import { DelimitedTextError, guessDelimiter, parseDelimited, toDelimited } from './delimitedText';

describe('delimited text', () => {
  it('reads fields with quotes, delimiters and line breaks, as spreadsheets copy and save them', () => {
    expect(parseDelimited('﻿a,"b,c","d ""e"""\r\n1,2\n3\r4\n', ',')).toEqual([['a', 'b,c', 'd "e"'], ['1', '2'], ['3'], ['4']]);
    expect(parseDelimited('x\t"two\nlines"\t\ny\t\t', '\t')).toEqual([['x', 'two\nlines', ''], ['y', '', '']]);
    expect(parseDelimited('a;b"c;d', ';')).toEqual([['a', 'b"c', 'd']]);
    expect(parseDelimited('', ',')).toEqual([]);
    expect(() => parseDelimited('"open', ',')).toThrow(DelimitedTextError);
  });

  it('writes rows back, quoting a field that holds the delimiter, a quote or a line break', () => {
    const rows = [['4', 'a\tb', 'say "hi"'], ['two\nlines', '']];
    const text = toDelimited(rows, '\t');
    expect(text).toBe('4\t"a\tb"\t"say ""hi"""\r\n"two\nlines"\t');
    expect(parseDelimited(text, '\t')).toEqual(rows);
  });

  it('guesses a CSV file’s delimiter from its first line', () => {
    expect(guessDelimiter('a,b,c\n1;2')).toBe(',');
    expect(guessDelimiter('fecha;valor\n2025;3,5')).toBe(';');
    expect(guessDelimiter('a\tb\n')).toBe('\t');
    expect(guessDelimiter('one')).toBe(',');
    // A title alone above, and decimal commas as many as the semicolons
    expect(guessDelimiter('Mood\r\n2024;72,4;71,8')).toBe(';');
  });
});
