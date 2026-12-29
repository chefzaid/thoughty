import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { calendarDouble } from '@/modules/writers-calendar/writers-calendar.test-helpers';
import { assertNotFeedingMetric, LifeLogFeedsService, NO_LOG_FEED, resolveLogFeed } from './life-log-feeds';

describe('resolveLogFeed', () => {
  /** The writer's logs, and the fields of log 4. */
  const runner = {
    query: jest.fn(async (sql: string, parameters: unknown[] = []) => {
      if (sql.includes('FROM life_logs')) return parameters[0] === 4 || parameters[0] === 5 ? [{ id: parameters[0] }] : [];
      const fields: Record<number, { type: string; labels?: Array<{ value: number }> }> = {
        9: { type: 'money' },
        10: { type: 'number' },
        11: { type: 'text' },
        12: { type: 'choice', labels: [{ value: 1 }, { value: 2 }] },
        13: { type: 'boolean' },
      };
      const found = parameters[1] === 4 ? fields[parameters[0] as number] : undefined;
      return found ? [found] : [];
    }),
  };

  beforeEach(() => jest.clearAllMocks());

  it('reads one of the writer’s logs, counting its items or summing a number or amount field of it, with optional filter', async () => {
    await expect(resolveLogFeed(runner, 7, 'log', null, { logId: 4 } as never)).resolves.toEqual({ logId: 4, logFieldId: null, logFilterFieldId: null, logFilterValue: null });
    await expect(resolveLogFeed(runner, 7, 'log', null, { logId: 4, logFieldId: 9 } as never)).resolves.toEqual({ logId: 4, logFieldId: 9, logFilterFieldId: null, logFilterValue: null });
    await expect(resolveLogFeed(runner, 7, 'log', null, { logId: 4, logFieldId: 10 } as never)).resolves.toEqual({ logId: 4, logFieldId: 10, logFilterFieldId: null, logFilterValue: null });
    await expect(resolveLogFeed(runner, 7, 'log', null, { logId: 4, logFieldId: 9, logFilterFieldId: 12, logFilterValue: 2 } as never))
      .resolves.toEqual({ logId: 4, logFieldId: 9, logFilterFieldId: 12, logFilterValue: 2 });
    await expect(resolveLogFeed(runner, 7, 'log', null, { logId: 4, logFilterFieldId: 13, logFilterValue: 1 } as never))
      .resolves.toEqual({ logId: 4, logFieldId: null, logFilterFieldId: 13, logFilterValue: 1 });
    expect(runner.query).toHaveBeenCalledWith(expect.stringContaining('a.user_id = $2'), [4, 7]);
  });

  it('keeps what a log metric reads unless changed, and clears field and filter on a new log', async () => {
    const current = { logId: 4, logFieldId: 9, logFilterFieldId: 12, logFilterValue: 2 };
    await expect(resolveLogFeed(runner, 7, 'log', current, {})).resolves.toEqual(current);
    await expect(resolveLogFeed(runner, 7, 'log', current, { logFieldId: null, logFilterFieldId: null } as never))
      .resolves.toEqual({ logId: 4, logFieldId: null, logFilterFieldId: null, logFilterValue: null });
    await expect(resolveLogFeed(runner, 7, 'log', current, { logId: 5 } as never))
      .resolves.toEqual({ logId: 5, logFieldId: null, logFilterFieldId: null, logFilterValue: null });
  });

  it('refuses a log metric without a log, another writer’s log, an invalid sum field, or a half/invalid category filter', async () => {
    await expectApiError(resolveLogFeed(runner, 7, 'log', null, {} as never), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    await expectApiError(resolveLogFeed(runner, 7, 'log', null, { logId: 8 } as never), NotFoundException, 'LIFE_LOG_NOT_FOUND');
    await expectApiError(resolveLogFeed(runner, 7, 'log', null, { logId: 4, logFieldId: 11 } as never), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    await expectApiError(resolveLogFeed(runner, 7, 'log', null, { logId: 5, logFieldId: 9 } as never), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    await expectApiError(resolveLogFeed(runner, 7, 'log', null, { logId: 4, logFilterFieldId: 12 } as never), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    await expectApiError(resolveLogFeed(runner, 7, 'log', null, { logId: 4, logFilterValue: 1 } as never), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    await expectApiError(resolveLogFeed(runner, 7, 'log', null, { logId: 4, logFilterFieldId: 11, logFilterValue: 1 } as never), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    await expectApiError(resolveLogFeed(runner, 7, 'log', null, { logId: 4, logFilterFieldId: 12, logFilterValue: 9 } as never), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    await expectApiError(resolveLogFeed(runner, 7, 'log', null, { logId: 4, logFilterFieldId: 13, logFilterValue: 2 } as never), BadRequestException, 'LIFE_LOG_FEED_INVALID');
  });

  it('gives another type no log, refusing one given, and lets go of a log metric’s', async () => {
    await expect(resolveLogFeed(runner, 7, 'number', { logId: 4, logFieldId: 9, logFilterFieldId: 12, logFilterValue: 1 }, {})).resolves.toEqual(NO_LOG_FEED);
    await expect(resolveLogFeed(runner, 7, 'number', null, { logId: null, logFieldId: null, logFilterFieldId: null, logFilterValue: null } as never)).resolves.toEqual(NO_LOG_FEED);
    await expectApiError(resolveLogFeed(runner, 7, 'number', null, { logId: 4 } as never), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    await expectApiError(resolveLogFeed(runner, 7, 'formula', null, { logFieldId: 9 } as never), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    await expectApiError(resolveLogFeed(runner, 7, 'number', null, { logFilterFieldId: 12 } as never), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    expect(runner.query).not.toHaveBeenCalled();
  });
});

describe('assertNotFeedingMetric', () => {
  it('lets a log or a field go when no metric reads it, and names the metrics that do', async () => {
    const runner = { query: jest.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([{ name: 'Travels' }, { name: 'Trips' }]) };
    await expect(assertNotFeedingMetric(runner, [4], [])).resolves.toBeUndefined();
    expect(runner.query).toHaveBeenCalledWith(expect.stringContaining('log_id = ANY($1::int[]) OR log_field_id = ANY($2::int[]) OR log_filter_field_id = ANY($2::int[])'), [[4], []]);
    const refused = assertNotFeedingMetric(runner, [], [9]);
    await expectApiError(refused, ConflictException, 'LIFE_LOG_FEEDS_METRIC');
    await expect(refused).rejects.toThrow('Fed to Travels, Trips');
  });
});

describe('LifeLogFeedsService', () => {
  const repository = { query: jest.fn() };
  const service = new LifeLogFeedsService(repository as never, calendarDouble() as never);

  beforeEach(() => jest.clearAllMocks());

  it('adds up each log metric’s periods from its items done or under way, by the day each began', async () => {
    await expect(service.sums(7, [])).resolves.toEqual(new Map());
    expect(repository.query).not.toHaveBeenCalled();

    repository.query.mockResolvedValue([
      { metricId: 30, periodStart: '2025-01-01', total: '2000.250000' },
      { metricId: 30, periodStart: '2026-01-01', total: '15.000000' },
      { metricId: 31, periodStart: '2025-05-01', total: '2' },
    ]);
    await expect(service.sums(7, [30, 31])).resolves.toEqual(new Map([
      [30, new Map([['2025-01-01', 2000.25], ['2026-01-01', 15]])],
      [31, new Map([['2025-05-01', 2]])],
    ]));
    const [sql, parameters] = repository.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain("i.status IN ('done', 'in_progress') AND i.occurred_on IS NOT NULL");
    expect(sql).toContain('m.log_filter_field_id IS NULL OR COALESCE(fv.choice_value::numeric, fv.number_value) = m.log_filter_value');
    expect(sql).toContain('HAVING m.log_field_id IS NULL OR COUNT(v.number_value) > 0');
    expect(parameters).toEqual([[30, 31], 1]);
  });

  it('says whether the log feeds a period, which then takes no value typed', async () => {
    repository.query.mockResolvedValueOnce([{ fed: true }]).mockResolvedValueOnce([{ fed: false }]);
    await expect(service.isFed(7, { id: 30, frequency: 'year' }, '2025-01-01')).resolves.toBe(true);
    await expect(service.isFed(7, { id: 30, frequency: 'week' }, '2025-03-03')).resolves.toBe(false);
    expect(repository.query).toHaveBeenLastCalledWith(expect.stringContaining('m.log_field_id IS NULL OR v.number_value IS NOT NULL'), [30, 'week', '2025-03-03', 1]);
  });
});
