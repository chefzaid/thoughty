import type { QueryRunner } from 'typeorm';
import { LifeErpLogFeedFilter1794528000000 } from './migrations/1794528000000-life-erp-log-feed-filter';

describe('LifeErpLogFeedFilter1794528000000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds optional log filter field and value columns and index on life_metrics', async () => {
    await new LifeErpLogFeedFilter1794528000000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('ADD COLUMN log_filter_field_id INTEGER NULL REFERENCES life_log_fields(id) ON DELETE RESTRICT');
    expect(sql()).toContain('ADD COLUMN log_filter_value INTEGER NULL');
    expect(sql()).toContain("CHECK ((log_filter_field_id IS NULL) = (log_filter_value IS NULL) AND (log_filter_field_id IS NULL OR type = 'log'))");
    expect(sql()).toContain('CREATE INDEX idx_life_metrics_log_filter_field');
  });

  it('drops the index, constraint, and columns on down', async () => {
    await new LifeErpLogFeedFilter1794528000000().down(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('DROP INDEX IF EXISTS idx_life_metrics_log_filter_field');
    expect(sql()).toContain('DROP CONSTRAINT IF EXISTS chk_life_metrics_log_filter');
    expect(sql()).toContain('DROP COLUMN IF EXISTS log_filter_value');
    expect(sql()).toContain('DROP COLUMN IF EXISTS log_filter_field_id');
  });
});
