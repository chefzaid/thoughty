import type { QueryRunner } from 'typeorm';
import { ModerationLift1791417600000 } from './migrations/1791417600000-moderation-lift';

describe('ModerationLift1791417600000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('lets the audit log record a lift, with the note only a lift carries', async () => {
    await new ModerationLift1791417600000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('DROP CONSTRAINT chk_moderation_actions_action');
    expect(sql()).toContain(
      "CHECK (action IN ('dismiss', 'request_private', 'hide_entry', 'remove_entry', 'suspend', 'ban', 'auto_hide', 'lift'))",
    );
    expect(sql()).toContain('ADD COLUMN note VARCHAR(500) NULL');
    expect(sql()).toContain("CHECK ((action = 'lift') = (note IS NOT NULL))");
  });

  it('forgets the lifts before putting the old list of actions back', async () => {
    await new ModerationLift1791417600000().down(queryRunner);

    expect(sql().indexOf("DELETE FROM moderation_actions WHERE action = 'lift'")).toBeLessThan(
      sql().indexOf('ADD CONSTRAINT chk_moderation_actions_action'),
    );
    expect(sql()).toContain('DROP COLUMN IF EXISTS note');
    expect(sql()).toContain("'suspend', 'ban', 'auto_hide'))");
    expect(sql()).not.toContain("'auto_hide', 'lift'");
  });
});
