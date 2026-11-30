import type { QueryRunner } from 'typeorm';
import { AiUsageTask1791590400000 } from './migrations/1791590400000-ai-usage-task';

describe('AiUsageTask1791590400000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds the nullable task and lets only the moderation pre-check’s rows go without a writer', async () => {
    await new AiUsageTask1791590400000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('ADD COLUMN task VARCHAR(20) NULL');
    expect(sql()).toContain('ALTER COLUMN user_id DROP NOT NULL');
    expect(sql()).toContain("CHECK (user_id IS NOT NULL OR (task IS NOT NULL AND task = 'moderation'))");
  });

  it('removes the writerless rows before the writer is required again, then the task', async () => {
    await new AiUsageTask1791590400000().down(queryRunner);

    expect(sql().indexOf('DELETE FROM ai_usage_events WHERE user_id IS NULL')).toBeLessThan(
      sql().indexOf('ALTER COLUMN user_id SET NOT NULL'),
    );
    expect(sql()).toContain('DROP CONSTRAINT IF EXISTS chk_ai_usage_events_writer');
    expect(sql()).toContain('DROP COLUMN IF EXISTS task');
  });
});
