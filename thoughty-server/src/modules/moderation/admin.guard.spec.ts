import type { ExecutionContext } from '@nestjs/common';
import { AdminGuard } from './admin.guard';

describe('AdminGuard', () => {
  const userRepository = { exists: jest.fn() };
  const guard = new AdminGuard(userRepository as never);
  const contextFor = (user?: { userId: number }) =>
    ({ switchToHttp: () => ({ getRequest: () => ({ user }) }) }) as unknown as ExecutionContext;

  beforeEach(() => jest.clearAllMocks());

  it('lets a live admin through, read from the database each time', async () => {
    userRepository.exists.mockResolvedValue(true);

    await expect(guard.canActivate(contextFor({ userId: 3 }))).resolves.toBe(true);
    expect(userRepository.exists).toHaveBeenCalledWith({
      where: expect.objectContaining({ id: 3, isAdmin: true }),
    });
  });

  it('refuses anyone else with ADMIN_ONLY, without a query when no one is signed in', async () => {
    userRepository.exists.mockResolvedValue(false);

    await expect(guard.canActivate(contextFor({ userId: 4 }))).rejects.toEqual(
      expect.objectContaining({ response: expect.objectContaining({ code: 'ADMIN_ONLY', statusCode: 403 }) }),
    );
    await expect(guard.canActivate(contextFor())).rejects.toEqual(
      expect.objectContaining({ response: expect.objectContaining({ code: 'ADMIN_ONLY' }) }),
    );
    expect(userRepository.exists).toHaveBeenCalledTimes(1);
  });
});
