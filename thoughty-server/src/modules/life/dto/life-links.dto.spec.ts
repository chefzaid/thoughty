import { invalidPropertiesLikeApi, parseLikeApi } from '@/common/validation/dto-validation.test-helpers';
import { UpdateLifeCheckInReminderDto } from '@/modules/life-check-in-reminder/dto';
import { CreateLifeAreaDto } from './life-areas.dto';
import { CreateLifeAreaEntryLinkDto, CreateLifeEntryLinkDto, LifeAreaEntriesQueryDto, LifeCheckInQueryDto } from './life-links.dto';
import { UpdateLifeMetricDto } from './life-metrics.dto';

describe('life links and check-in DTOs', () => {
  it('links an area to a diary and to tags, trimmed and each once', async () => {
    await expect(parseLikeApi(CreateLifeAreaDto, { name: 'Health', diaryId: 4, tags: [' sport ', 'sport', '', 'run'] }))
      .resolves.toMatchObject({ diaryId: 4, tags: ['sport', 'run'] });
    await expect(invalidPropertiesLikeApi(CreateLifeAreaDto, { name: 'Health', diaryId: null, tags: [] })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(CreateLifeAreaDto, { name: 'Health', diaryId: 0 })).resolves.toEqual(['diaryId']);
    await expect(invalidPropertiesLikeApi(CreateLifeAreaDto, { name: 'Health', tags: Array.from({ length: 11 }, (_, index) => `t${index}`) })).resolves.toEqual(['tags']);
    await expect(invalidPropertiesLikeApi(CreateLifeAreaDto, { name: 'Health', tags: ['x'.repeat(51)] })).resolves.toEqual(['tags']);
    await expect(invalidPropertiesLikeApi(CreateLifeAreaDto, { name: 'Health', tags: 'sport' })).resolves.toEqual(['tags']);
  });

  it('asks a metric in check-ins or not with a boolean', async () => {
    await expect(invalidPropertiesLikeApi(UpdateLifeMetricDto, { checkIn: false })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(UpdateLifeMetricDto, { checkIn: 'no' })).resolves.toEqual(['checkIn']);
  });

  it('links an entry by its id to a period named as values are', async () => {
    await expect(invalidPropertiesLikeApi(CreateLifeEntryLinkDto, { period: '2026-03', entryId: 120 })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(CreateLifeEntryLinkDto, { period: 202603, entryId: 0 })).resolves.toEqual(['period', 'entryId']);
    await expect(invalidPropertiesLikeApi(CreateLifeAreaEntryLinkDto, { frequency: 'month', period: '2026-03', entryId: 120 })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(CreateLifeAreaEntryLinkDto, { frequency: 'decade', period: 2026, entryId: 0 })).resolves.toEqual(['frequency', 'period', 'entryId']);
  });

  it('reads an area’s entries up to fifty at a time, and the check-in from a day', async () => {
    await expect(parseLikeApi(LifeAreaEntriesQueryDto, { limit: '20' }, 'query')).resolves.toMatchObject({ limit: 20 });
    await expect(invalidPropertiesLikeApi(LifeAreaEntriesQueryDto, { limit: '51' }, 'query')).resolves.toEqual(['limit']);
    await expect(invalidPropertiesLikeApi(LifeCheckInQueryDto, { today: '2026-12-05' }, 'query')).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(LifeCheckInQueryDto, { today: '5 December' }, 'query')).resolves.toEqual(['today']);
  });

  it('saves the check-in reminder with both switches and a whole hour, in the writer’s time zone', async () => {
    const valid = { enabled: true, push: false, deliveryHour: 19 };
    await expect(invalidPropertiesLikeApi(UpdateLifeCheckInReminderDto, valid)).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(UpdateLifeCheckInReminderDto, { ...valid, timeZone: 'Europe/Paris' })).resolves.toEqual(['timeZone']);
    await expect(invalidPropertiesLikeApi(UpdateLifeCheckInReminderDto, { ...valid, push: 'yes', deliveryHour: 24 })).resolves.toEqual(['push', 'deliveryHour']);
  });
});
