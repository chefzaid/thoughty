import { describe, expect, it } from 'vitest';

import type { LifeLogField, LifeLogItem } from '../../services/api';
import { fieldReader, logRecords, productReader, recordFields, recordGroupFields, volumeFields } from './lifeLogRecords';

const exercise = { id: 1, name: 'Exercise', type: 'text', labels: [] } as unknown as LifeLogField;
const muscle = { id: 2, name: 'Muscle group', type: 'choice', labels: [{ value: 1, label: 'Legs' }, { value: 2, label: 'Chest' }] } as unknown as LifeLogField;
const load = { id: 5, name: 'Load', type: 'number', unit: 'kg', labels: [] } as unknown as LifeLogField;
const item = (id: number, occurredOn: string | null, name: string | null, kg: number | null, group = 1) => ({
  id, title: `Set ${id}`, occurredOn,
  values: [
    ...(name === null ? [] : [{ fieldId: 1, value: null, text: name, date: null }]),
    { fieldId: 2, value: group, text: null, date: null },
    ...(kg === null ? [] : [{ fieldId: 5, value: kg, text: null, date: null }]),
  ],
}) as unknown as LifeLogItem;
const items = [
  item(6, '2026-03-01', 'squat', 100),
  item(5, '2026-02-01', 'Bench press', 70, 2),
  item(4, '2026-02-01', 'Squat ', 105),
  item(3, '2026-01-01', 'Squat', 90),
  item(2, null, 'Squat', 200),
  item(1, '2026-01-02', 'Deadlift', null),
];

describe('a log’s records', () => {
  it('keeps the best, the latest and the change of each kind, the most items first, words matched whatever the case', () => {
    const records = logRecords(items, fieldReader(load), exercise);
    expect(records.map(({ name, best, latest, change, average, count }) => [name, best.value, best.item.id, latest.value, latest.item.id, change, average, count])).toEqual([
      ['Squat', 105, 4, 100, 6, 10, 98.33, 3],
      ['Bench press', 70, 5, 70, 5, 0, 70, 1],
    ]);
  });

  it('keeps them by a choice, or for the whole log, and finds the fields they can use', () => {
    expect(logRecords(items, fieldReader(load), muscle).map(({ name, count }) => [name, count])).toEqual([['Legs', 3], ['Chest', 1]]);
    expect(logRecords(items, fieldReader(load), null).map(({ name, best, count }) => [name, best.value, count])).toEqual([[null, 105, 4]]);
    expect(recordFields([exercise, muscle, load]).map((field) => field.id)).toEqual([5]);
    expect(recordGroupFields([exercise, muscle, load]).map((field) => field.id)).toEqual([1, 2]);
  });

  it('multiplies two or more number fields into a volume, an item missing one left out', () => {
    const reps = { id: 6, name: 'Reps', type: 'number', unit: null, labels: [] } as unknown as LifeLogField;
    const withReps = (each: LifeLogItem, count: number | null) => ({ ...each, values: [...each.values, ...(count === null ? [] : [{ fieldId: 6, value: count, text: null, date: null }])] }) as LifeLogItem;
    const sets = [withReps(items[0]!, 5), withReps(items[2]!, 3), withReps(items[3]!, null)];
    expect(volumeFields([exercise, load])).toEqual([]);
    expect(volumeFields([exercise, reps, load]).map((field) => field.id)).toEqual([6, 5]);
    expect(logRecords(sets, productReader([reps, load]), exercise).map(({ best, latest, count }) => [best.value, latest.value, count])).toEqual([[500, 500, 2]]);
  });
});
