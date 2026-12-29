import { BadRequestException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { fieldDefinitionOf, resolveFieldDefinition, storedLogValue, type LifeLogFieldDefinition } from './life-log-fields';

/** Expects `run` to throw the coded error. */
const expectApiErrorSync = (run: () => unknown, Exception: Parameters<typeof expectApiError>[1], code: Parameters<typeof expectApiError>[2]) =>
  expectApiError(Promise.resolve().then(run), Exception, code);

const definition = (changes: Partial<LifeLogFieldDefinition>): LifeLogFieldDefinition => ({
  type: 'text', minValue: null, maxValue: null, unit: null, labels: [], ...changes,
});

describe('resolveFieldDefinition', () => {
  it('follows the metric rules for a rating, a number, yes or no, a choice and a text', async () => {
    expect(resolveFieldDefinition(null, { name: 'Rating', type: 'rating' })).toEqual({ type: 'rating', minValue: 1, maxValue: 5, unit: null, labels: [] });
    expect(resolveFieldDefinition(null, { name: 'Pages', type: 'number', minValue: 0, unit: 'pages' })).toEqual({ type: 'number', minValue: 0, maxValue: null, unit: 'pages', labels: [] });
    expect(resolveFieldDefinition(null, { name: 'Read again', type: 'boolean' })).toMatchObject({ type: 'boolean', minValue: 0, maxValue: 1 });
    expect(resolveFieldDefinition(null, { name: 'Length', type: 'duration', unit: 'hours', minValue: 0 })).toEqual({ type: 'duration', minValue: 0, maxValue: null, unit: 'hours', labels: [] });
    expect(resolveFieldDefinition(null, { name: 'How often', type: 'frequency' })).toMatchObject({ type: 'frequency', minValue: 0, maxValue: 4 });
    expect(resolveFieldDefinition(null, { name: 'Direction', type: 'trend' })).toMatchObject({ type: 'trend', minValue: -2, maxValue: 2 });
    expect(resolveFieldDefinition(null, { name: 'Note' })).toMatchObject({ type: 'text' });
    await expectApiErrorSync(() => resolveFieldDefinition(null, { name: 'With', type: 'choice', labels: [{ value: 1, label: 'Solo' }] }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
  });

  it('keeps an amount’s currency as its unit, and changes it as a number’s', async () => {
    const money = resolveFieldDefinition(null, { name: 'Cost', type: 'money', unit: '€', minValue: 0 });
    expect(money).toEqual({ type: 'money', minValue: 0, maxValue: null, unit: '€', labels: [] });
    expect(resolveFieldDefinition(money, { maxValue: 5000 })).toEqual({ ...money, maxValue: 5000 });
    await expectApiErrorSync(() => resolveFieldDefinition(money, { minValue: 10, maxValue: 1 }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
  });

  it('gives a day and a link no range, unit or words', async () => {
    expect(resolveFieldDefinition(null, { name: 'Booked', type: 'date' })).toEqual(definition({ type: 'date' }));
    expect(resolveFieldDefinition(definition({ type: 'rating', minValue: 1, maxValue: 5 }), { type: 'link', minValue: null })).toEqual(definition({ type: 'link' }));
    await expectApiErrorSync(() => resolveFieldDefinition(null, { name: 'Site', type: 'link', unit: 'px' }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
    await expectApiErrorSync(() => resolveFieldDefinition(null, { name: 'Day', type: 'date', labels: [{ value: 1, label: 'One' }] }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
  });

  it('reads a stored field’s definition', async () => {
    expect(fieldDefinitionOf({ type: 'money', minValue: '0.000000', maxValue: null, unit: '$', labels: null as never })).toEqual({ type: 'money', minValue: 0, maxValue: null, unit: '$', labels: [] });
  });
});

describe('storedLogValue', () => {
  const choice = definition({ type: 'choice', labels: [{ value: 1, label: 'Solo' }, { value: 2, label: 'Friends' }] });

  it('stores each kind of value in its own column, and nothing for a value left empty', async () => {
    expect(storedLogValue(definition({}), { fieldId: 1, text: 'Portugal' })).toEqual({ numberValue: null, choiceValue: null, textValue: 'Portugal', dateValue: null });
    expect(storedLogValue(choice, { fieldId: 1, value: 2 })).toEqual({ numberValue: null, choiceValue: 2, textValue: null, dateValue: null });
    expect(storedLogValue(definition({ type: 'money', minValue: 0 }), { fieldId: 1, value: 12.5 })).toMatchObject({ numberValue: '12.5' });
    expect(storedLogValue(definition({ type: 'rating', minValue: 1, maxValue: 5 }), { fieldId: 1, value: 4 })).toMatchObject({ numberValue: '4' });
    expect(storedLogValue(definition({ type: 'duration', unit: 'hours', minValue: 0 }), { fieldId: 1, value: 1.5 })).toMatchObject({ numberValue: '1.5' });
    expect(storedLogValue(definition({ type: 'frequency', minValue: 0, maxValue: 4 }), { fieldId: 1, value: 3 })).toMatchObject({ numberValue: '3' });
    expect(storedLogValue(definition({ type: 'trend', minValue: -2, maxValue: 2 }), { fieldId: 1, value: -1 })).toMatchObject({ numberValue: '-1' });
    expect(storedLogValue(definition({ type: 'date' }), { fieldId: 1, date: '2024-02-01' })).toMatchObject({ dateValue: '2024-02-01' });
    expect(storedLogValue(definition({ type: 'link' }), { fieldId: 1, text: 'https://example.com/a' })).toMatchObject({ textValue: 'https://example.com/a' });
    expect(storedLogValue(definition({}), { fieldId: 1, text: null, value: null })).toBeNull();
  });

  it('refuses a value of the wrong kind, outside the field’s range or options, or a link that is not a web address', async () => {
    const refuse = (field: LifeLogFieldDefinition, input: Parameters<typeof storedLogValue>[1]) =>
      expectApiErrorSync(() => storedLogValue(field, input), BadRequestException, 'LIFE_LOG_VALUE_INVALID');
    await refuse(choice, { fieldId: 1, value: 3 });
    await refuse(definition({}), { fieldId: 1, value: 3 });
    await refuse(definition({ type: 'link' }), { fieldId: 1, text: 'javascript:alert(1)' });
    await refuse(definition({ type: 'link' }), { fieldId: 1, text: 'not a link' });
    await refuse(definition({ type: 'link' }), { fieldId: 1, value: 1 });
    await refuse(definition({ type: 'date' }), { fieldId: 1, text: 'yesterday' });
    await refuse(definition({ type: 'date' }), { fieldId: 1, date: '2101-01-01' });
    await refuse(definition({ type: 'money', minValue: 0 }), { fieldId: 1, value: -2 });
    await refuse(definition({ type: 'duration', unit: 'minutes', minValue: 0 }), { fieldId: 1, value: -5 });
    await refuse(definition({ type: 'frequency', minValue: 0, maxValue: 4 }), { fieldId: 1, value: 5 });
    await refuse(definition({ type: 'trend', minValue: -2, maxValue: 2 }), { fieldId: 1, value: 3 });
    await refuse(definition({ type: 'number' }), { fieldId: 1, text: 'twelve' });
    await refuse(definition({}), { fieldId: 1, text: 'two', date: '2024-01-01' });
  });
});
