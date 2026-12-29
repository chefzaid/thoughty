import { describe, expect, it } from 'vitest';

import type { LifeLog } from '../../services/api';
import { logItemAutoTagText, mergeSuggestedLogTags } from './lifeLogAutoTag';

const trips: Pick<LifeLog, 'name' | 'fields'> = {
  name: 'Trips',
  fields: [
    { id: 1, logId: 4, name: 'Country', type: 'text', minValue: null, maxValue: null, unit: null, labels: [], position: 0 },
    { id: 2, logId: 4, name: 'Region', type: 'choice', minValue: null, maxValue: null, unit: null, labels: [{ value: 1, label: 'Europe' }, { value: 2, label: 'Asia' }], position: 1 },
    { id: 3, logId: 4, name: 'Expenses', type: 'money', minValue: 0, maxValue: null, unit: '€', labels: [], position: 2 },
    { id: 4, logId: 4, name: 'Solo', type: 'boolean', minValue: null, maxValue: null, unit: null, labels: [], position: 3 },
    { id: 5, logId: 4, name: 'Photos', type: 'link', minValue: null, maxValue: null, unit: null, labels: [], position: 4 },
  ],
};

describe('lifeLogAutoTag', () => {
  it('formats the log name, title and non-link filled fields into readable text for AI tagging', () => {
    expect(logItemAutoTagText(trips, '   ', { 1: 'Portugal' }, { yes: 'Yes', no: 'No' })).toBe('');
    expect(logItemAutoTagText(
      trips,
      ' Lisbon weekend ',
      { 1: 'Portugal', 2: '1', 3: '640', 4: '1', 5: 'https://photos.example.com' },
      { yes: 'Yes', no: 'No' },
    )).toBe('Trips: Lisbon weekend\nCountry: Portugal\nRegion: Europe\nExpenses: 640 €\nSolo: Yes');
  });

  it('merges suggested tags without case-insensitive duplicates and stops at the item limit', () => {
    expect(mergeSuggestedLogTags(['Travel'], [' travel ', 'Portugal', 'Europe', 'portugal', ''])).toEqual({
      tags: ['Travel', 'Portugal', 'Europe'],
      added: 2,
    });
    expect(mergeSuggestedLogTags(['a', 'b'], ['c', 'd'], 3)).toEqual({
      tags: ['a', 'b', 'c'],
      added: 1,
    });
  });
});
