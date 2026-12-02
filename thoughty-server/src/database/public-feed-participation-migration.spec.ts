import type { QueryRunner } from 'typeorm';
import { PublicFeedParticipation1792195200000 } from './migrations/1792195200000-public-feed-participation';

describe('PublicFeedParticipation1792195200000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds the switch, on for every account, new and existing', async () => {
    await new PublicFeedParticipation1792195200000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toBe('ALTER TABLE users ADD COLUMN public_feed BOOLEAN NOT NULL DEFAULT true');
  });

  it('drops the switch on the way down', async () => {
    await new PublicFeedParticipation1792195200000().down(queryRunner);

    expect(sql()).toBe('ALTER TABLE users DROP COLUMN IF EXISTS public_feed');
  });
});
