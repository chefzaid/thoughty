import type { QueryRunner } from 'typeorm';
import { LifeErpItemTags1793836800000 } from './migrations/1793836800000-life-erp-item-tags';

describe('LifeErpItemTags1793836800000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('gives log items tags, none by default, found by tag', async () => {
    await new LifeErpItemTags1793836800000().up(queryRunner);

    expect(sql()).toContain("ADD COLUMN tags TEXT[] NOT NULL DEFAULT '{}'");
    expect(sql()).toContain('USING GIN (tags)');
  });

  it('drops them going down', async () => {
    await new LifeErpItemTags1793836800000().down(queryRunner);

    expect(sql()).toContain('DROP INDEX IF EXISTS idx_life_log_items_tags');
    expect(sql()).toContain('DROP COLUMN IF EXISTS tags');
  });
});
