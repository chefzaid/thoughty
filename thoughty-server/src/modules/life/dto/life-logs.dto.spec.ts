import { invalidPropertiesLikeApi, parseLikeApi } from '@/common/validation/dto-validation.test-helpers';
import { CreateLifeLogDto, CreateLifeLogFieldDto, CreateLifeLogItemDto, LIFE_LOG_FIELD_LIMIT, UpdateLifeLogDto, UpdateLifeLogItemDto } from './life-logs.dto';

describe('life log DTOs', () => {
  it('takes a log’s name and icon, trimmed, with its first fields', async () => {
    await expect(parseLikeApi(CreateLifeLogDto, { name: ' Trips ', icon: ' ', fields: [{ name: ' Country ', type: 'text' }] }))
      .resolves.toMatchObject({ name: 'Trips', icon: null, fields: [{ name: 'Country', type: 'text' }] });
    await expect(invalidPropertiesLikeApi(CreateLifeLogDto, { name: '' })).resolves.toEqual(['name']);
    await expect(invalidPropertiesLikeApi(CreateLifeLogDto, { name: 'Trips', fields: Array.from({ length: LIFE_LOG_FIELD_LIMIT + 1 }, (_, index) => ({ name: `F${index}`, type: 'text' })) }))
      .resolves.toEqual(['fields']);
    await expect(invalidPropertiesLikeApi(UpdateLifeLogDto, { archived: 'yes' })).resolves.toEqual(['archived']);
    await expect(invalidPropertiesLikeApi(UpdateLifeLogDto, { areaId: 3 })).resolves.toEqual(['areaId']);
  });

  it('takes the field types built so far, and refuses the others', async () => {
    for (const type of ['rating', 'number', 'boolean', 'choice', 'text', 'date', 'money', 'link']) {
      await expect(invalidPropertiesLikeApi(CreateLifeLogFieldDto, { name: 'Field', type })).resolves.toEqual([]);
    }
    await expect(invalidPropertiesLikeApi(CreateLifeLogFieldDto, { name: 'Who', type: 'people' })).resolves.toEqual(['type']);
    await expect(invalidPropertiesLikeApi(CreateLifeLogFieldDto, { name: 'Cost', type: 'money', unit: 'x'.repeat(21) })).resolves.toEqual(['unit']);
  });

  it('takes an item’s title, status, days and values', async () => {
    await expect(parseLikeApi(CreateLifeLogItemDto, {
      title: ' Lisbon ', status: 'wishlist', occurredOn: '2024-05-10', values: [{ fieldId: 31, text: ' Portugal ' }, { fieldId: 32, date: null }],
    })).resolves.toMatchObject({ title: 'Lisbon', values: [{ fieldId: 31, text: 'Portugal' }, { fieldId: 32, date: null }] });
    await expect(invalidPropertiesLikeApi(CreateLifeLogItemDto, { title: 'x'.repeat(201) })).resolves.toEqual(['title']);
    await expect(invalidPropertiesLikeApi(CreateLifeLogItemDto, { title: 'Rome', status: 'someday' })).resolves.toEqual(['status']);
    await expect(invalidPropertiesLikeApi(CreateLifeLogItemDto, { title: 'Rome', occurredOn: '2024-02-30' })).resolves.toEqual(['occurredOn']);
    await expect(invalidPropertiesLikeApi(CreateLifeLogItemDto, { title: 'Rome', values: [{ fieldId: 1.5 }] })).resolves.toEqual(['values.0.fieldId']);
    await expect(invalidPropertiesLikeApi(CreateLifeLogItemDto, { title: 'Rome', values: [{ fieldId: 1, value: 'three' }] })).resolves.toEqual(['values.0.value']);
    await expect(invalidPropertiesLikeApi(UpdateLifeLogItemDto, { status: 'done' })).resolves.toEqual([]);
  });
});
