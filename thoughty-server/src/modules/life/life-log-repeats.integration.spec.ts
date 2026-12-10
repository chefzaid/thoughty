import { BadRequestException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeLog, LifeLogField, LifeLogItem, LifeSubArea, User } from '@/database/entities';
import { addDays } from '@/modules/writers-calendar/writers-calendar';
import { LifeAreasService } from './life-areas.service';
import { LifeLogItemsService } from './life-log-items.service';
import { LifeLogRepeatsService } from './life-log-repeats';
import { LifeLogsService } from './life-logs.service';

/** Today in Paris, the zone of a writer who never chose one. */
const parisToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());

describePostgres('PostgreSQL Life ERP repeating log items', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let logs: LifeLogsService;
  let items: LifeLogItemsService;
  let repeats: LifeLogRepeatsService;
  let writerId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    logs = new LifeLogsService(dataSource.getRepository(LifeLog), dataSource.getRepository(LifeLogField), areas);
    items = new LifeLogItemsService(dataSource.getRepository(LifeLogItem), logs);
    repeats = new LifeLogRepeatsService(dataSource.getRepository(LifeLogItem));
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    writerId = (await dataSource.getRepository(User).save({ username: 'writer', email: 'writer@example.com' })).id;
  });

  const sessionsLog = async () => {
    const health = await areas.create(writerId, { name: 'Health' });
    return logs.create(writerId, health.id, { name: 'Sessions', fields: [{ name: 'Cost', type: 'money', unit: '€' }, { name: 'Coach', type: 'text' }] });
  };
  const titlesAndDays = async (logId: number) => (await items.list(writerId, logId)).items.map((item) => [item.title, item.occurredOn, item.endedOn]);

  it('adds the copies due once saved, with the fields and length, never again, and keeps a deleted copy deleted', async () => {
    const sessions = await sessionsLog();
    const [cost, coach] = sessions.fields;
    const today = parisToday();
    const first = addDays(today, -21);
    const gym = await items.create(writerId, sessions.id, {
      title: 'Gym',
      occurredOn: first,
      endedOn: addDays(first, 1),
      repeatEvery: 'week',
      tags: ['gym', ' gym ', 'sport'],
      values: [{ fieldId: cost!.id, value: 12.5 }, { fieldId: coach!.id, text: 'Sam' }],
    });

    expect(gym).toMatchObject({ repeatEvery: 'week', repeatUntil: null, tags: ['gym', 'sport'] });
    expect(await titlesAndDays(sessions.id)).toEqual([
      ['Gym', today, addDays(today, 1)],
      ['Gym', addDays(today, -7), addDays(today, -6)],
      ['Gym', addDays(today, -14), addDays(today, -13)],
      ['Gym', first, addDays(first, 1)],
    ]);
    const copies = (await items.list(writerId, sessions.id)).items.filter((item) => item.id !== gym.id);
    expect(copies.every((copy) => copy.repeatEvery === null && copy.values.length === 2 && copy.values[0]!.value === 12.5)).toBe(true);
    expect(copies.map((copy) => copy.tags)).toEqual([['gym', 'sport'], ['gym', 'sport'], ['gym', 'sport']]);

    await items.delete(writerId, copies[0]!.id);
    expect(await repeats.fillDue()).toBe(0);
    expect(await titlesAndDays(sessions.id)).toHaveLength(3);
  });

  it('stops at the last day, waits while the log is archived, and refuses a repeat without a day or ending before it', async () => {
    const sessions = await sessionsLog();
    const today = parisToday();
    const first = addDays(today, -28);
    const music = await items.create(writerId, sessions.id, { title: 'Music', occurredOn: first, repeatEvery: 'week', repeatUntil: addDays(first, 10) });
    expect((await items.list(writerId, sessions.id)).items.map((item) => item.occurredOn)).toEqual([addDays(first, 7), first]);

    await items.update(writerId, music.id, { repeatUntil: null });
    expect((await items.list(writerId, sessions.id)).items).toHaveLength(5);
    await logs.update(writerId, sessions.id, { archived: true });
    await dataSource.query('UPDATE life_log_items SET repeated_on = $2 WHERE id = $1', [music.id, addDays(first, 7)]);
    expect(await repeats.fillDue()).toBe(0);
    await logs.update(writerId, sessions.id, { archived: false });

    await expectApiError(items.create(writerId, sessions.id, { title: 'Someday', repeatEvery: 'month' }), BadRequestException, 'LIFE_DATES_INVALID');
    await expectApiError(items.update(writerId, music.id, { repeatUntil: addDays(first, -1) }), BadRequestException, 'LIFE_DATES_INVALID');
    const off = await items.update(writerId, music.id, { repeatEvery: null });
    expect(off).toMatchObject({ repeatEvery: null, repeatUntil: null });
  });
});
