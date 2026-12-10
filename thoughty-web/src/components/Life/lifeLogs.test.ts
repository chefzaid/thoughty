import { describe, expect, it } from 'vitest';

import type { LifeLogField, LifeLogItem } from '../../services/api';
import { lifeWords } from './lifeCells';
import { logFieldDraft, logFieldFields } from './lifeLogFieldDraft';
import { logMatrix } from './lifeLogMatrix';
import {
  dayText,
  fieldInputText,
  fieldValueText,
  filterLogItems,
  groupLogItems,
  isWebLink,
  itemDaysText,
  moneyText,
  parseFieldInput,
} from './lifeLogs';
import { lifeNumberFormat } from './lifeValues';
import { t } from './life.test-helpers';

const field = (overrides: Partial<LifeLogField>): LifeLogField => ({ id: 1, logId: 4, name: 'Field', type: 'text', minValue: null, maxValue: null, unit: null, labels: [], position: 0, ...overrides });
const company = field({ id: 2, name: 'With', type: 'choice', labels: [{ value: 1, label: 'Solo' }, { value: 2, label: 'Friends' }] });
const cost = field({ id: 3, name: 'Cost', type: 'money', unit: '€', minValue: 0 });
const item = (overrides: Partial<LifeLogItem>): LifeLogItem => ({
  id: 10, logId: 4, title: 'Lisbon', status: 'done', occurredOn: '2024-05-10', endedOn: null, repeatEvery: null, repeatUntil: null, tags: [], values: [], createdAt: '', updatedAt: '', ...overrides,
});
const words = lifeWords(t);
const format = lifeNumberFormat('en');

describe('lifeLogs', () => {
  it('filters by status, or keeps what happened (done or under way)', () => {
    const items = [item({ id: 1 }), item({ id: 2, status: 'wishlist' }), item({ id: 3, status: 'in_progress' }), item({ id: 4, status: 'abandoned' })];
    expect(filterLogItems(items, 'all').map((one) => one.id)).toEqual([1, 2, 3, 4]);
    expect(filterLogItems(items, 'logged').map((one) => one.id)).toEqual([1, 3]);
    expect(filterLogItems(items, 'wishlist').map((one) => one.id)).toEqual([2]);
  });

  it('shows each kind of value in the reader’s words', () => {
    const value = (fields: Partial<{ value: number; text: string; date: string }>) => ({ fieldId: 1, value: null, text: null, date: null, ...fields });
    expect(fieldValueText(company, value({ value: 2 }), words, 'en')).toBe('Friends');
    expect(fieldValueText(company, value({ value: 9 }), words, 'en')).toBe('9');
    expect(fieldValueText(field({ type: 'boolean' }), value({ value: 1 }), words, 'en')).toBe('Yes');
    expect(fieldValueText(field({ type: 'boolean' }), value({ value: 0 }), words, 'en')).toBe('No');
    expect(fieldValueText(field({ type: 'rating', labels: [{ value: 5, label: 'Excellent' }] }), value({ value: 5 }), words, 'en')).toBe('5 · Excellent');
    expect(fieldValueText(field({ type: 'rating' }), value({ value: 3 }), words, 'en')).toBe('3');
    expect(fieldValueText(cost, value({ value: 640.5 }), words, 'fr')).toBe('640,50 €');
    expect(fieldValueText(field({ type: 'number', unit: 'km' }), value({ value: 12 }), words, 'en')).toBe('12 km');
    expect(fieldValueText(field({ type: 'number' }), value({ value: 12 }), words, 'en')).toBe('12');
    expect(fieldValueText(field({ type: 'date' }), value({ date: '2024-02-01' }), words, 'en')).toBe('Feb 1, 2024');
    expect(fieldValueText(field({}), value({ text: 'Portugal' }), words, 'en')).toBe('Portugal');
    expect(fieldValueText(field({}), undefined, words, 'en')).toBe('');
    expect(fieldValueText(field({}), value({}), words, 'en')).toBe('');
    expect(moneyText(12, '$', 'en')).toBe('$12');
    expect(moneyText(12, null, 'en')).toBe('12');
    expect(dayText('2024-02-01', 'fr')).toBe('1 févr. 2024');
    expect(itemDaysText(item({ endedOn: '2024-05-14' }), 'en')).toBe('May 10, 2024 – May 14, 2024');
    expect(itemDaysText(item({ occurredOn: null }), 'en')).toBe('');
  });

  it('reads what the form holds for each type, and says why it cannot', () => {
    expect(parseFieldInput(field({}), '  ', words, format)).toEqual({ input: null });
    expect(parseFieldInput(field({}), ' Portugal ', words, format)).toEqual({ input: { text: 'Portugal' } });
    expect(parseFieldInput(field({}), 'x'.repeat(501), words, format)).toEqual({ problem: { key: 'lifeValueTextTooLong', params: { count: 500 } } });
    expect(parseFieldInput(field({ type: 'link' }), 'https://example.com', words, format)).toEqual({ input: { text: 'https://example.com' } });
    expect(parseFieldInput(field({ type: 'link' }), 'javascript:alert(1)', words, format)).toEqual({ problem: { key: 'lifeLogLinkInvalid' } });
    expect(parseFieldInput(field({ type: 'date' }), '2024-02-01', words, format)).toEqual({ input: { date: '2024-02-01' } });
    expect(parseFieldInput(field({ type: 'date' }), 'yesterday', words, format)).toEqual({ problem: { key: 'lifeLogDateInvalid' } });
    expect(parseFieldInput(company, '2', words, format)).toEqual({ input: { value: 2 } });
    expect(parseFieldInput(cost, '12,5', words, format)).toEqual({ input: { value: 12.5 } });
    expect(parseFieldInput(cost, '-3', words, format)).toEqual({ problem: { key: 'lifeValueAtLeast', params: { min: '0' } } });
    expect(parseFieldInput(cost, 'lots', words, format)).toEqual({ problem: { key: 'lifeValueNotANumber' } });
    expect(parseFieldInput(field({ type: 'rating', minValue: 1, maxValue: 5 }), '6', words, format)).toEqual({ problem: { key: 'lifeValueRatingRange', params: { min: '1', max: '5' } } });
    expect(fieldInputText({ fieldId: 1, value: 12.5, text: null, date: null }, lifeNumberFormat('fr'))).toBe('12,5');
    expect(fieldInputText({ fieldId: 1, value: null, text: null, date: '2024-02-01' }, format)).toBe('2024-02-01');
    expect(fieldInputText(undefined, format)).toBe('');
    expect(isWebLink('ftp://example.com')).toBe(false);
  });

  it('groups items by a choice field’s options, those without one last', () => {
    const items = [item({ id: 1, values: [{ fieldId: 2, value: 2, text: null, date: null }] }), item({ id: 2 }), item({ id: 3, values: [{ fieldId: 2, value: 1, text: null, date: null }] })];
    expect(groupLogItems(items, company, t).map((group) => [group.title, group.items.map((one) => one.id)])).toEqual([['Solo', [3]], ['Friends', [1]], ['Not set', [2]]]);
    expect(groupLogItems(items, null, t)).toEqual([{ key: 'all', title: null, items }]);
  });
});

describe('logMatrix', () => {
  const amount = (value: number) => [{ fieldId: 3, value, text: null, date: null }];
  const items = [
    item({ id: 1, occurredOn: '2024-05-10', values: amount(600) }),
    item({ id: 2, occurredOn: '2024-05-28', status: 'in_progress', values: amount(100.25) }),
    item({ id: 3, occurredOn: '2022-01-02', values: amount(50) }),
    item({ id: 4, occurredOn: null }),
    item({ id: 5, occurredOn: '2023-03-03', status: 'wishlist', values: amount(999) }),
  ];

  it('counts what happened by the month it began, with empty years kept, and totals and averages a year', () => {
    const matrix = logMatrix(items, { kind: 'count' }, 2025)!;
    expect(matrix.rows.map((row) => [row.year, row.total])).toEqual([[2025, 0], [2024, 2], [2023, 0], [2022, 1]]);
    expect(matrix.rows[1]!.months[4]).toBe(2);
    expect(matrix.monthTotals[4]).toBe(2);
    expect(matrix.total).toBe(3);
    expect(matrix.yearAverage).toBe(0.75);
    expect(matrix.monthAverages[0]).toBe(0.25);
  });

  it('sums an amount, leaving out items without one, and is empty with nothing that happened', () => {
    const matrix = logMatrix(items, { kind: 'sum', fieldId: 3 }, 2024)!;
    expect(matrix.rows.map((row) => row.total)).toEqual([700.25, 0, 50]);
    expect(logMatrix([items[3]!, items[4]!], { kind: 'count' }, 2024)).toBeNull();
  });
});

describe('lifeLogFieldDraft', () => {
  it('starts a new field as a text with the language’s currency ready, and an edited one from its definition', () => {
    expect(logFieldFields(undefined, 'fr')).toMatchObject({ type: 'text', unit: '€', scaleMin: '1', scaleMax: '5' });
    expect(logFieldFields(undefined, 'en').unit).toBe('$');
    expect(logFieldFields(field({ type: 'rating', minValue: 0, maxValue: 10 }), 'en')).toMatchObject({ scaleMin: '0', scaleMax: '10', minValue: '' });
    expect(logFieldFields(company, 'en').options).toEqual([{ key: 1, label: 'Solo' }, { key: 2, label: 'Friends' }]);
  });

  it('checks the name, a rating’s scale, a range and a choice’s options, keeping option keys', () => {
    const base = logFieldFields(undefined, 'en');
    expect(logFieldDraft({ ...base, name: ' ' })).toEqual({ problem: { field: 'name', key: 'lifeLogFieldNameRequired' } });
    expect(logFieldDraft({ ...base, name: 'Note' })).toEqual({ draft: { name: 'Note', type: 'text', minValue: null, maxValue: null, unit: null, labels: [] } });
    expect(logFieldDraft({ ...base, name: 'Rating', type: 'rating', scaleMax: '1' })).toEqual({ problem: { field: 'scale', key: 'lifeMetricScaleInvalid' } });
    expect(logFieldDraft({ ...base, name: 'Rating', type: 'rating' })).toMatchObject({ draft: { minValue: 1, maxValue: 5 } });
    expect(logFieldDraft({ ...base, name: 'Cost', type: 'money', minValue: '10', maxValue: '1' })).toEqual({ problem: { field: 'range', key: 'lifeMetricRangeInvalid' } });
    expect(logFieldDraft({ ...base, name: 'Cost', type: 'money', minValue: '0', maxValue: '' })).toMatchObject({ draft: { type: 'money', minValue: 0, maxValue: null, unit: '$' } });
    expect(logFieldDraft({ ...base, name: 'With', type: 'choice' })).toEqual({ problem: { field: 'options', key: 'lifeMetricOptionsInvalid' } });
    const options = [{ key: 2, label: 'Friends' }, { key: null, label: 'Family' }];
    expect(logFieldDraft({ ...base, name: 'With', type: 'choice', options }, [1, 2])).toMatchObject({ draft: { labels: [{ value: 2, label: 'Friends' }, { value: 3, label: 'Family' }] } });
  });
});
