import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { asUnlocked } from '@/common/content-lock/content-lock.test-helpers';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeEra, LifeEvent, LifeMetric, LifeSubArea, User } from '@/database/entities';
import { LifeErasService } from '@/modules/life-eras/life-eras.service';
import { LifeAreasService } from './life-areas.service';
import { collectLifeEventsForDownload } from './life-download';
import { LifeEventsService } from './life-events.service';
import { LifeMetricsService } from './life-metrics.service';

describePostgres('PostgreSQL Life ERP life events and state spans', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let metrics: LifeMetricsService;
  let eras: LifeErasService;
  let events: LifeEventsService;
  let writerId: number;
  let otherId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    metrics = new LifeMetricsService(dataSource.getRepository(LifeMetric), areas);
    eras = new LifeErasService(dataSource.getRepository(LifeEra));
    events = new LifeEventsService(dataSource.getRepository(LifeEvent));
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    writerId = (await dataSource.getRepository(User).save({ username: 'writer', email: 'writer@example.com' })).id;
    otherId = (await dataSource.getRepository(User).save({ username: 'other', email: 'other@example.com' })).id;
  });

  const entry = async (userId: number, date: string, title: string | null, extra = '') => {
    const [{ id }] = (await dataSource.query(
      `INSERT INTO entries (user_id, date, title, content${extra ? `, ${extra.split('=')[0]}` : ''}) VALUES ($1, $2, $3, 'The **day** it happened'${extra ? `, ${extra.split('=')[1]}` : ''}) RETURNING id`,
      [userId, date, title],
    )) as { id: number }[];
    return id;
  };

  it('marks entries as life events with their area and impact, read with the entry’s day, words and photos', async () => {
    const socials = await areas.create(writerId, { name: 'Socials' });
    const moved = await entry(writerId, '2024-06-14', 'Moved to Lisbon');
    const breakup = await entry(writerId, '2021-03-02', null);
    await dataSource.query(
      `INSERT INTO attachments (user_id, entry_id, original_filename, stored_filename, mimetype, size)
       VALUES ($1, $2, 'note.pdf', 'n.pdf', 'application/pdf', 10), ($1, $2, 'Lisbon.webp', 'l.webp', 'image/webp', 10)`,
      [writerId, moved],
    );

    await expect(events.set(writerId, moved, { impact: 2, areaId: socials.id })).resolves.toMatchObject({
      entryId: moved, date: '2024-06-14', title: 'Moved to Lisbon', excerpt: 'The day it happened', areaId: socials.id, impact: 2,
      photos: [expect.objectContaining({ storedFilename: 'l.webp', originalFilename: 'Lisbon.webp' })],
    });
    await events.set(writerId, breakup, { impact: -1, areaId: socials.id });
    await expect(events.set(writerId, breakup, { impact: -2 })).resolves.toMatchObject({ areaId: null, impact: -2, photos: [] });

    const listed = await events.list(writerId);
    expect(listed.events.map((event) => [event.entryId, event.impact])).toEqual([[breakup, -2], [moved, 2]]);
    expect(await collectLifeEventsForDownload(dataSource, writerId)).toEqual([
      expect.objectContaining({ entryId: breakup, areaId: null, impact: -2 }),
      expect.objectContaining({ entryId: moved, areaId: socials.id, impact: 2 }),
    ]);

    // Another writer's entry or area is refused, as is an entry in the recycle bin or a sealed time capsule
    const theirs = await entry(otherId, '2024-01-01', 'Theirs');
    const theirArea = await areas.create(otherId, { name: 'Work' });
    await expectApiError(events.set(writerId, theirs, { impact: 1 }), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(events.set(writerId, moved, { impact: 1, areaId: theirArea.id }), NotFoundException, 'LIFE_AREA_NOT_FOUND');
    const capsule = await entry(writerId, '2025-01-01', 'Later', `sealed_until=NOW() + interval '1 year'`);
    await expectApiError(events.set(writerId, capsule, { impact: 1 }), NotFoundException, 'ENTRY_NOT_FOUND');
    expect((await events.list(otherId)).events).toEqual([]);
  });

  it('leaves out entries in the recycle bin and, unless unlocked, locked ones; the mark goes with the entry and the area', async () => {
    const health = await areas.create(writerId, { name: 'Health' });
    const surgery = await entry(writerId, '2022-09-01', 'Surgery');
    const locked = await entry(writerId, '2023-01-01', 'Private', 'is_locked=TRUE');
    await events.set(writerId, surgery, { impact: -2, areaId: health.id });
    await events.set(writerId, locked, { impact: 1 });

    expect((await events.list(writerId)).events.map((event) => event.entryId)).toEqual([surgery]);
    expect((await asUnlocked(writerId, () => events.list(writerId))).events.map((event) => event.entryId)).toEqual([surgery, locked]);

    await dataSource.query('UPDATE entries SET deleted_at = NOW() WHERE id = $1', [surgery]);
    expect((await events.list(writerId)).events).toEqual([]);
    await dataSource.query('UPDATE entries SET deleted_at = NULL WHERE id = $1', [surgery]);
    await areas.delete(writerId, health.id);
    expect((await events.list(writerId)).events[0]).toMatchObject({ entryId: surgery, areaId: null });

    await expect(events.unset(writerId, surgery)).resolves.toEqual({ success: true });
    await expectApiError(events.unset(writerId, surgery), NotFoundException, 'LIFE_EVENT_NOT_FOUND');
    await dataSource.query('DELETE FROM entries WHERE id = $1', [locked]);
    expect(await dataSource.query('SELECT id FROM life_events')).toEqual([]);
  });

  it('gives eras an area of the writer’s and a state, kept when the area goes', async () => {
    const socials = await areas.create(writerId, { name: 'Socials' });
    const era = await eras.create(writerId, { name: 'With Sam', startDate: '2018-05-01', areaId: socials.id, state: 'In a relationship' });
    expect(era).toMatchObject({ areaId: socials.id, state: 'In a relationship' });
    const theirArea = await areas.create(otherId, { name: 'Work' });
    await expectApiError(eras.update(writerId, era.id, { areaId: theirArea.id }), NotFoundException, 'LIFE_AREA_NOT_FOUND');

    await areas.delete(writerId, socials.id);
    expect((await eras.list(writerId)).lifeEras[0]).toMatchObject({ areaId: null, state: 'In a relationship' });
  });

  it('keeps a formula measuring the share of a period in a state, with no metric to read', async () => {
    const socials = await areas.create(writerId, { name: 'Socials' });
    const share = await metrics.create(writerId, socials.id, { name: 'Months together', type: 'formula', frequency: 'year', formula: 'share("In a relationship") * 12' });
    expect(share.formula).toBe('share("In a relationship") * 12');
    expect(await dataSource.query('SELECT * FROM life_metric_inputs')).toEqual([]);
    await expectApiError(
      metrics.create(writerId, socials.id, { name: 'Wrong', type: 'formula', frequency: 'year', formula: 'share(12)' }),
      BadRequestException,
      'LIFE_FORMULA_INVALID',
    );
  });
});
