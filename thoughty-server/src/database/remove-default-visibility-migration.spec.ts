import type { QueryRunner } from 'typeorm';
import { RemoveDefaultVisibility1792281600000 } from './migrations/1792281600000-remove-default-visibility';

describe('RemoveDefaultVisibility1792281600000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;

  beforeEach(() => jest.clearAllMocks());

  it('removes every stored writer-wide default visibility, and nothing else', async () => {
    await new RemoveDefaultVisibility1792281600000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(queryRunner.query).toHaveBeenCalledWith("DELETE FROM settings WHERE key = 'defaultVisibility'");
  });

  it('brings nothing back when rolled back', async () => {
    await new RemoveDefaultVisibility1792281600000().down();

    expect(queryRunner.query).not.toHaveBeenCalled();
  });
});
