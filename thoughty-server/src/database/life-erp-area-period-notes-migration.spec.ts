import type { QueryRunner } from 'typeorm';
import { LifeErpAreaPeriodNotes1794614400000 } from './migrations/1794614400000-life-erp-area-period-notes';

describe('LifeErpAreaPeriodNotes1794614400000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds area_id and frequency to life_entry_links and extends chk_life_entry_links_target', async () => {
    await new LifeErpAreaPeriodNotes1794614400000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('ADD COLUMN area_id INTEGER NULL REFERENCES life_areas(id) ON DELETE CASCADE');
    expect(sql()).toContain('ADD COLUMN frequency VARCHAR(10) NULL');
    expect(sql()).toContain("frequency IN ('day', 'week', 'month', 'quarter', 'year')");
    expect(sql()).toContain('CREATE UNIQUE INDEX uq_life_entry_links_area_period_entry');
  });

  it('removes area period notes and restores the previous target constraint on down', async () => {
    await new LifeErpAreaPeriodNotes1794614400000().down(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('DELETE FROM life_entry_links WHERE area_id IS NOT NULL');
    expect(sql()).toContain('DROP INDEX IF EXISTS uq_life_entry_links_area_period_entry');
    expect(sql()).toContain('DROP COLUMN IF EXISTS area_id');
    expect(sql()).toContain('DROP COLUMN IF EXISTS frequency');
  });
});
