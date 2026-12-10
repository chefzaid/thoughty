import { describe, expect, it } from 'vitest';

import type { LifeLogField, LifeLogItem } from '../../services/api';
import { searchLogItems } from './lifeLogSearch';

const fields = [
  { id: 1, name: 'Country', type: 'text', labels: [] },
  { id: 2, name: 'Region', type: 'choice', labels: [{ value: 1, label: 'Europe' }, { value: 2, label: 'Asie' }] },
  { id: 3, name: 'Cost', type: 'money', labels: [] },
] as unknown as LifeLogField[];
const item = (id: number, title: string, values: { fieldId: number; value?: number; text?: string }[]) =>
  ({ id, title, tags: id === 3 ? ['andalusia'] : [], values: values.map((value) => ({ value: null, text: null, date: null, ...value })) }) as unknown as LifeLogItem;
const items = [item(1, 'Lisbonne', [{ fieldId: 1, text: 'Portugal' }, { fieldId: 2, value: 1 }, { fieldId: 3, value: 640 }]), item(2, 'Kyōto', [{ fieldId: 2, value: 2 }]), item(3, 'Séville', [])];
const titles = (query: string) => searchLogItems(items, query, fields).map((each) => each.title);

describe('searching a log’s items', () => {
  it('finds every word in the title, the tags, the words and the choices, whatever the case and accents', () => {
    expect(titles('')).toEqual(['Lisbonne', 'Kyōto', 'Séville']);
    expect(titles('seville')).toEqual(['Séville']);
    expect(titles('KYOTO asie')).toEqual(['Kyōto']);
    expect(titles('portugal europe')).toEqual(['Lisbonne']);
    expect(titles('640')).toEqual([]);
    expect(titles('lisbonne asie')).toEqual([]);
    expect(titles('ANDALUSIA')).toEqual(['Séville']);
  });
});
