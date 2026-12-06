import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeSubArea, LifeYearOutlook, User } from '@/database/entities';
import { LifeAreasService } from './life-areas.service';
import { collectLifeOutlooksForDownload } from './life-download';
import { LifeOutlooksService } from './life-outlooks.service';

describePostgres('PostgreSQL Life ERP year outlooks', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let outlooks: LifeOutlooksService;
  let writerId: number;
  let otherId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    outlooks = new LifeOutlooksService(dataSource.getRepository(LifeYearOutlook));
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    writerId = (await dataSource.getRepository(User).save({ username: 'writer', email: 'writer@example.com' })).id;
    otherId = (await dataSource.getRepository(User).save({ username: 'other', email: 'other@example.com' })).id;
  });

  it('keeps one outlook per year for each area and for the life as a whole, changed in place and taken away once empty', async () => {
    const work = await areas.create(writerId, { name: 'Work' });
    const health = await areas.create(writerId, { name: 'Health' });

    const life = await outlooks.set(writerId, 2026, { hope: 7, intention: 'Slow down, and say yes to the trip.' });
    expect(life.outlook).toMatchObject({ year: 2026, areaId: null, hope: 7, intention: 'Slow down, and say yes to the trip.' });
    await outlooks.set(writerId, 2026, { areaId: work.id, hope: 6 });
    await outlooks.set(writerId, 2026, { areaId: health.id, intention: 'Run twice a week' });
    await outlooks.set(writerId, 2025, { areaId: work.id, hope: 8 });
    const changed = await outlooks.set(writerId, 2026, { areaId: work.id, hope: 5, intention: 'Ask for the new team' });
    expect(changed.outlook).toMatchObject({ areaId: work.id, hope: 5, intention: 'Ask for the new team' });

    const listed = await outlooks.list(writerId);
    expect(listed.outlooks.map((each) => [each.year, each.areaId, each.hope])).toEqual([
      [2025, work.id, 8], [2026, null, 7], [2026, work.id, 5], [2026, health.id, null],
    ]);
    expect(listed.limit).toBe(2000);

    // An empty intention counts as none: with no hope either, the outlook goes
    await expect(outlooks.set(writerId, 2026, { areaId: health.id, intention: null, hope: null })).resolves.toEqual({ outlook: null });
    expect((await outlooks.list(writerId)).outlooks).toHaveLength(3);

    await expectApiError(outlooks.set(writerId, 1899, { hope: 5 }), BadRequestException, 'LIFE_PERIOD_INVALID');
    await expectApiError(outlooks.set(otherId, 2026, { areaId: work.id, hope: 5 }), NotFoundException, 'LIFE_AREA_NOT_FOUND');
    expect((await outlooks.list(otherId)).outlooks).toEqual([]);

    // An area's outlooks go with it; the rest are in the data download and go with the account
    await areas.delete(writerId, work.id);
    const download = await collectLifeOutlooksForDownload(dataSource, writerId);
    expect(download).toEqual([expect.objectContaining({ year: 2026, areaId: null, hope: 7, intention: 'Slow down, and say yes to the trip.' })]);
    await dataSource.query('DELETE FROM users WHERE id = $1', [writerId]);
    expect(await dataSource.query('SELECT id FROM life_year_outlooks')).toEqual([]);
  });
});
