import { describe, expect, it } from 'vitest';

import type { LifeLogField, LifeLogItem } from '../../services/api';
import { fieldSortWay, sortLogItems } from './lifeLogSort';

const field = (id: number, type: LifeLogField['type']) => ({ id, logId: 4, name: `Field ${id}`, type, minValue: null, maxValue: null, unit: null, labels: [], position: id }) as LifeLogField;
const fields = [field(1, 'rating'), field(2, 'text'), field(3, 'date'), field(4, 'choice')];
const item = (id: number, title: string, occurredOn: string | null, status: LifeLogItem['status'], values: { fieldId: number; value?: number; text?: string; date?: string }[]) =>
  ({ id, title, occurredOn, endedOn: null, status, values: values.map((value) => ({ value: null, text: null, date: null, ...value })) }) as unknown as LifeLogItem;

const items = [
  item(1, 'lisbon', '2025-05-10', 'done', [{ fieldId: 1, value: 4 }, { fieldId: 2, text: 'Portugal' }, { fieldId: 3, date: '2025-04-01' }, { fieldId: 4, value: 2 }]),
  item(2, 'Kyoto', null, 'wishlist', [{ fieldId: 2, text: 'japan' }]),
  item(3, 'Antwerp', '2024-03-02', 'done', [{ fieldId: 1, value: 5 }, { fieldId: 4, value: 1 }]),
  item(4, 'Porto', '2025-09-01', 'planned', [{ fieldId: 1, value: 4 }, { fieldId: 3, date: '2025-01-15' }]),
];
const titles = (sort: Parameters<typeof sortLogItems>[1]) => sortLogItems(items, sort, fields).map((each) => each.title);

describe('sorting a log’s items', () => {
  it('keeps the API’s newest first, and sorts oldest first, by title and by status, the undated last', () => {
    expect(titles('newest')).toEqual(['lisbon', 'Kyoto', 'Antwerp', 'Porto']);
    expect(titles('oldest')).toEqual(['Antwerp', 'lisbon', 'Porto', 'Kyoto']);
    expect(titles('title')).toEqual(['Antwerp', 'Kyoto', 'lisbon', 'Porto']);
    expect(titles('status')).toEqual(['Kyoto', 'Porto', 'lisbon', 'Antwerp']);
  });

  it('sorts by a field: numbers highest first, words A to Z, dates earliest first, choices in their order, those without last', () => {
    expect(titles('field:1')).toEqual(['Antwerp', 'Porto', 'lisbon', 'Kyoto']);
    expect(titles('field:2')).toEqual(['Kyoto', 'lisbon', 'Porto', 'Antwerp']);
    expect(titles('field:3')).toEqual(['Porto', 'lisbon', 'Antwerp', 'Kyoto']);
    expect(titles('field:4')).toEqual(['Antwerp', 'lisbon', 'Porto', 'Kyoto']);
    expect(titles('field:99')).toEqual(['Porto', 'lisbon', 'Antwerp', 'Kyoto']);
    expect([fieldSortWay(field(1, 'money')), fieldSortWay(field(1, 'link')), fieldSortWay(field(1, 'date')), fieldSortWay(field(1, 'boolean'))]).toEqual(['highest', 'order', 'earliest', 'highest']);
  });
});
