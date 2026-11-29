import { GUARDS_METADATA } from '@nestjs/common/constants';
import { RATE_LIMITS } from '@/common';
import { AdminGuard } from './admin.guard';
import { AdminModerationController } from './admin-moderation.controller';
import { ReportsController } from './reports.controller';

describe('moderation controllers', () => {
  const user = { userId: 4 };

  afterEach(() => jest.clearAllMocks());

  it('reports an entry as the signed-in reader, under the strict report limit', async () => {
    const service = { report: jest.fn().mockResolvedValue({ entryId: 9, reason: 'spam', reportedAt: 'now' }) };
    const controller = new ReportsController(service as never);

    await expect(controller.report(user as never, 9, { reason: 'spam' })).resolves.toEqual(
      expect.objectContaining({ entryId: 9 }),
    );
    expect(service.report).toHaveBeenCalledWith(4, 9, { reason: 'spam' });
    expect(Reflect.getMetadata('THROTTLER:LIMITdefault', controller.report)).toBe(RATE_LIMITS.entryReport.limit);
    expect(RATE_LIMITS.entryReport).toEqual({ limit: 10, ttl: 60 * 60 * 1000 });
  });

  it('guards every admin route with AdminGuard, and decides as the admin signed in', async () => {
    const service = {
      listOpen: jest.fn().mockResolvedValue({ cases: [] }),
      decide: jest.fn().mockResolvedValue({ entryId: 9, outcome: 'dismiss', resolvedReports: 1, actions: ['dismiss'] }),
    };
    const controller = new AdminModerationController(service as never);

    expect(Reflect.getMetadata(GUARDS_METADATA, AdminModerationController)).toEqual([AdminGuard]);
    await expect(controller.list()).resolves.toEqual({ cases: [] });
    await expect(controller.decide(user as never, 9, { outcome: 'dismiss' })).resolves.toEqual(
      expect.objectContaining({ actions: ['dismiss'] }),
    );
    expect(service.decide).toHaveBeenCalledWith(4, 9, { outcome: 'dismiss' });
  });
});
