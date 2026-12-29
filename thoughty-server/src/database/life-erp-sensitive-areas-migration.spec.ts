import type { QueryRunner } from 'typeorm';
import { LifeErpSensitiveAreas1794182400000 } from './migrations/1794182400000-life-erp-sensitive-areas';

describe('LifeErpSensitiveAreas1794182400000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds a sensitive flag on life_areas, false by default', async () => {
    await new LifeErpSensitiveAreas1794182400000().up(queryRunner);

    expect(sql()).toContain('ALTER TABLE life_areas');
    expect(sql()).toContain('ADD COLUMN sensitive BOOLEAN NOT NULL DEFAULT FALSE');
  });

  it('drops the column going down', async () => {
    await new LifeErpSensitiveAreas1794182400000().down(queryRunner);

    expect(sql()).toContain('DROP COLUMN IF EXISTS sensitive');
  });
});
