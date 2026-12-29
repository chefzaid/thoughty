import type { QueryRunner } from 'typeorm';
import { LifeErpEraRating1794355200000 } from './migrations/1794355200000-life-erp-era-rating';

describe('LifeErpEraRating1794355200000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds an optional 1 to 5 quality rating column to life_eras', async () => {
    await new LifeErpEraRating1794355200000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('ADD COLUMN rating SMALLINT NULL');
    expect(sql()).toContain('CONSTRAINT chk_life_eras_rating CHECK (rating IS NULL OR rating BETWEEN 1 AND 5)');
  });

  it('drops the constraint and column on down', async () => {
    await new LifeErpEraRating1794355200000().down(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('DROP CONSTRAINT IF EXISTS chk_life_eras_rating');
    expect(sql()).toContain('DROP COLUMN IF EXISTS rating');
  });
});
