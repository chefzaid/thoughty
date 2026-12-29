import { describe, expect, it } from 'vitest';

import { getTranslation } from '../../utils/translations';
import { metric } from './life.test-helpers';
import { legendItems, lifeCellHint, lifeCellText, lifeOptions, lifeWords, matchOption, parseLifeCell, takesWords } from './lifeCells';
import { lifeNumberFormat } from './lifeValues';

const english = lifeWords((key, params) => getTranslation('en', key, params));
const french = lifeWords((key, params) => getTranslation('fr', key, params));
const format = lifeNumberFormat('en');
const sleep = metric({ name: 'Sleep', type: 'duration', unit: 'hours', minValue: null, maxValue: 24, labels: [] });
const gym = metric({ name: 'Gym', type: 'boolean', minValue: 0, maxValue: 1, labels: [] });
const program = metric({ name: 'Program', type: 'choice', minValue: null, maxValue: null, labels: [{ value: 3, label: 'Push' }, { value: 1, label: 'Pull' }, { value: 4, label: 'Legs' }] });
const often = metric({ name: 'Friends', type: 'frequency', minValue: 0, maxValue: 4, labels: [] });
const skin = metric({ name: 'Skin', type: 'trend', minValue: -2, maxValue: 2, labels: [] });
const notes = metric({ name: 'Notes', type: 'text', minValue: null, maxValue: null, labels: [] });
const value = (number: number | null, text: string | null = null) => ({ kind: 'value', value: { value: number, text, notApplicable: false } });

describe('lifeCells', () => {
  it('reads no data and not applicable the same way for every type', () => {
    for (const each of [sleep, gym, program, often, skin, notes]) {
      expect(parseLifeCell(each, ' ? ', english, format)).toEqual({ kind: 'empty' });
      expect(parseLifeCell(each, '', english, format)).toEqual({ kind: 'empty' });
      expect(parseLifeCell(each, 'N/A', english, format)).toEqual({ kind: 'notApplicable' });
    }
    expect(parseLifeCell(notes, 's.o.', french, format)).toEqual({ kind: 'notApplicable' });
  });

  it('reads a duration as a number in its unit, or hours and minutes', () => {
    expect(parseLifeCell(sleep, '7,5', english, format)).toEqual(value(7.5));
    expect(parseLifeCell(sleep, '7:30', english, format)).toEqual(value(7.5));
    expect(parseLifeCell(sleep, '7h20', english, format)).toEqual(value(7.333333));
    expect(parseLifeCell(sleep, '45m', english, format)).toEqual(value(0.75));
    expect(parseLifeCell({ ...sleep, unit: 'minutes', maxValue: null }, '1h30', english, format)).toEqual(value(90));
    expect(parseLifeCell({ ...sleep, unit: 'days' }, '7:30', english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueNotANumber' } });
    expect(parseLifeCell(sleep, '25', english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueAtMost', params: { max: '24' } } });
    expect(parseLifeCell({ ...sleep, maxValue: null }, '-1', english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueAtLeast', params: { min: '0' } } });
  });

  it('reads yes and no in any of the app’s languages', () => {
    for (const yes of ['yes', 'Y', 'oui', 'Sí', 'x', '1']) expect(parseLifeCell(gym, yes, english, format)).toEqual(value(1));
    for (const no of ['No', 'n', 'NON', '0']) expect(parseLifeCell(gym, no, french, format)).toEqual(value(0));
    expect(parseLifeCell(gym, 'maybe', english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueYesNo', params: { yes: 'Yes', no: 'No' } } });
  });

  it('reads an option by its word, its start or its number, keeping a choice’s own keys', () => {
    expect(parseLifeCell(program, 'pull', english, format)).toEqual(value(1));
    expect(parseLifeCell(program, 'Le', english, format)).toEqual(value(4));
    expect(parseLifeCell(program, '1', english, format)).toEqual(value(3));
    expect(parseLifeCell(program, 'P', english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueOption', params: { options: 'Push, Pull, Legs' } } });
    expect(parseLifeCell(often, 'souv', french, format)).toEqual(value(3));
    expect(parseLifeCell(often, 'never', english, format)).toEqual(value(0));
    expect(parseLifeCell(often, '5', english, format)).toEqual(value(4));
    expect(matchOption(['Été', 'Hiver'], 'ete')).toBe(0);
    expect(matchOption(['A', 'B'], '3')).toBeNull();
  });

  it('reads a trend as its mark, a number from -2 to 2 or its word, never by position', () => {
    expect(parseLifeCell(skin, '--', english, format)).toEqual(value(-2));
    expect(parseLifeCell(skin, '−', english, format)).toEqual(value(-1));
    expect(parseLifeCell(skin, ' - ', english, format)).toEqual(value(-1));
    expect(parseLifeCell(gym, '-', english, format)).toEqual({ kind: 'empty' });
    expect(parseLifeCell(skin, '=', english, format)).toEqual(value(0));
    expect(parseLifeCell(skin, '++', english, format)).toEqual(value(2));
    expect(parseLifeCell(skin, '1', english, format)).toEqual(value(1));
    expect(parseLifeCell(skin, 'much b', english, format)).toEqual(value(2));
    expect(parseLifeCell(skin, 'mieux', french, format)).toEqual(value(1));
    expect(parseLifeCell(skin, '+++', english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueTrend' } });
  });

  it('keeps a text’s words, up to 500 characters', () => {
    expect(parseLifeCell(notes, '  New job in May ', english, format)).toEqual(value(null, 'New job in May'));
    expect(parseLifeCell(notes, 'x'.repeat(501), english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueTextTooLong', params: { count: 500 } } });
  });

  it('shows each value in its metric’s words, with a hint for ratings and trends', () => {
    const cell = (number: number | null, text: string | null = null) => ({ value: number, text, notApplicable: false });
    expect(lifeCellText(sleep, cell(7.5), english, format)).toBe('7:30');
    expect(lifeCellText(sleep, cell(8), english, format)).toBe('8');
    expect(lifeCellText({ ...sleep, unit: 'days' }, cell(2.5), english, format)).toBe('2.5');
    expect(lifeCellText(gym, cell(1), french, format)).toBe('Oui');
    expect(lifeCellText(program, cell(4), english, format)).toBe('Legs');
    expect(lifeCellText(program, cell(9), english, format)).toBe('9');
    expect(lifeCellText(often, cell(2), english, format)).toBe('Sometimes');
    expect(lifeCellText(skin, cell(-1), english, format)).toBe('-');
    expect(lifeCellText(notes, cell(null, 'Moved'), english, format)).toBe('Moved');
    expect(lifeCellText(notes, { value: null, text: null, notApplicable: true }, english, format)).toBe('n/a');
    expect(lifeCellText(metric(), cell(null), english, format)).toBe('');
    expect(lifeCellText(metric(), undefined, english, format)).toBe('');
    expect(lifeCellHint(skin, cell(2), english)).toBe('Much better');
    expect(lifeCellHint(metric(), cell(5), english)).toBe('Excellent');
    // The journal's mood averages its entries' moods: its word is the nearest mood's
    const mood = metric({ name: 'Mood', type: 'mood', minValue: 1, maxValue: 5, labels: [{ value: 3, label: 'Okay' }, { value: 4, label: 'Good' }] });
    expect([lifeCellHint(mood, cell(3.67), english), lifeCellHint(mood, cell(3.2), english)]).toEqual(['Good', 'Okay']);
    expect(takesWords(mood)).toBe(false);
    expect(lifeCellHint(gym, cell(1), english)).toBeNull();
    expect(lifeCellHint(metric(), undefined, english)).toBeNull();
  });

  it('reads a marker typed after | beside a value, and shows it as typed', () => {
    const mood = metric({ name: 'Love life' });
    expect(parseLifeCell(mood, '2 | breakup ', english, format)).toEqual({ kind: 'value', value: { value: 2, text: null, notApplicable: false, marker: 'breakup' } });
    expect(parseLifeCell(mood, '2|', english, format)).toEqual({ kind: 'value', value: { value: 2, text: null, notApplicable: false, marker: '' } });
    expect(parseLifeCell(notes, 'Moved | new city | again', english, format)).toEqual({ kind: 'value', value: { value: null, text: 'Moved', notApplicable: false, marker: 'new city | again' } });
    expect(parseLifeCell(mood, 'n/a | abroad', english, format)).toEqual({ kind: 'value', value: { value: null, text: null, notApplicable: true, marker: 'abroad' } });
    expect(parseLifeCell(gym, 'yes | first time', english, format)).toMatchObject({ value: { value: 1, marker: 'first time' } });
    // Never on its own, nor past 100 characters; a value the metric refuses is said first
    expect(parseLifeCell(mood, ' | breakup', english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueMarkerAlone' } });
    expect(parseLifeCell(mood, `2 | ${'x'.repeat(101)}`, english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueMarkerTooLong', params: { count: 100 } } });
    expect(parseLifeCell(mood, '9 | breakup', english, format)).toMatchObject({ kind: 'invalid', problem: { key: 'lifeValueRatingRange' } });

    expect(lifeCellText(mood, { value: 2, text: null, notApplicable: false, marker: 'breakup' }, english, format)).toBe('2 | breakup');
    expect(lifeCellText(mood, { value: 2, text: null, notApplicable: false, marker: '' }, english, format)).toBe('2 |');
    expect(lifeCellText(mood, { value: null, text: null, notApplicable: true, marker: 'abroad' }, english, format)).toBe('n/a | abroad');
    expect(lifeCellText(mood, { value: 2, text: null, notApplicable: false }, english, format)).toBe('2');
  });

  it('reads and shows partial-period coverage after @, alone or alongside a marker', () => {
    const mood = metric({ name: 'Happiness' });
    expect(parseLifeCell(mood, '4 @50%', english, format)).toEqual({ kind: 'value', value: { value: 4, text: null, notApplicable: false, coverage: 0.5 } });
    expect(parseLifeCell(mood, '4 @33,3% | started mid-month', english, format)).toEqual({
      kind: 'value', value: { value: 4, text: null, notApplicable: false, coverage: 0.333, marker: 'started mid-month' },
    });
    expect(parseLifeCell(mood, '4 @100%', english, format)).toEqual({ kind: 'value', value: { value: 4, text: null, notApplicable: false } });
    expect(parseLifeCell(notes, 'alice@example.com', english, format)).toEqual(value(null, 'alice@example.com'));
    expect(parseLifeCell(mood, '@50%', english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueCoverageAlone' } });
    expect(parseLifeCell(mood, '4 @0%', english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueCoverageRange' } });
    expect(parseLifeCell(mood, '4 @105%', english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueCoverageRange' } });
    expect(parseLifeCell(mood, 'n/a @50%', english, format)).toEqual({ kind: 'invalid', problem: { key: 'lifeValueCoverageNotApplicable' } });

    expect(lifeCellText(mood, { value: 4, text: null, notApplicable: false, coverage: 0.5 }, english, format)).toBe('4 @50%');
    expect(lifeCellText(mood, { value: 4, text: null, notApplicable: false, coverage: 0.5, marker: 'moved' }, english, format)).toBe('4 @50% | moved');
    expect(lifeCellText(mood, { value: 4, text: null, notApplicable: false, coverage: 1 }, english, format)).toBe('4');
  });

  it('lists the words each type takes under its grid, and which cells take words', () => {
    expect(legendItems(program, english, format)).toEqual(['1 Push', '2 Pull', '3 Legs']);
    expect(legendItems(skin, english, format)[0]).toBe('-- Much worse');
    expect(legendItems(gym, english, format)).toEqual(['Yes', 'No']);
    expect(legendItems(metric(), english, format)).toEqual(['5 = Excellent']);
    expect(legendItems(sleep, english, format)).toEqual([]);
    expect(lifeOptions(sleep, english)).toEqual([]);
    expect([sleep, gym, program, notes, metric()].map(takesWords)).toEqual([false, true, true, true, false]);
  });
});
