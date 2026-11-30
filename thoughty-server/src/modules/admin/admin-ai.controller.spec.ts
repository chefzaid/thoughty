import { GUARDS_METADATA } from '@nestjs/common/constants';
import { RATE_LIMITS } from '@/common';
import { AdminGuard } from '@/modules/moderation/admin.guard';
import { AdminAiController } from './admin-ai.controller';

describe('AdminAiController', () => {
  const user = { userId: 4 };
  const models = { list: jest.fn(), set: jest.fn(), clear: jest.fn() };
  const usage = { report: jest.fn() };
  const access = { listDisabled: jest.fn(), lookup: jest.fn(), set: jest.fn() };
  const controller = new AdminAiController(models as never, usage as never, access as never);

  afterEach(() => jest.clearAllMocks());

  it('guards every route with AdminGuard, and its writes with the admin limit', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, AdminAiController)).toEqual([AdminGuard]);
    for (const write of [controller.setModel, controller.clearModel, controller.setAccess]) {
      expect(Reflect.getMetadata('THROTTLER:LIMITdefault', write)).toBe(RATE_LIMITS.adminWrite.limit);
    }
    expect(RATE_LIMITS.adminWrite).toEqual({ limit: 30, ttl: 15 * 60 * 1000 });
  });

  it('changes models as the admin signed in', async () => {
    await controller.listModels();
    await controller.setModel(user as never, { task: 'chat' }, { model: 'a/b' });
    await controller.clearModel(user as never, { task: 'chat' });

    expect(models.list).toHaveBeenCalled();
    expect(models.set).toHaveBeenCalledWith(4, 'chat', 'a/b');
    expect(models.clear).toHaveBeenCalledWith(4, 'chat');
  });

  it('reports usage over 30 days unless asked otherwise', async () => {
    await controller.getUsage({});
    await controller.getUsage({ days: 90 });

    expect(usage.report.mock.calls).toEqual([[30], [90]]);
  });

  it('finds writers and changes their AI access as the admin signed in', async () => {
    await controller.listDisabled();
    await controller.lookupWriter({ writer: 'maya' });
    await controller.setAccess(user as never, 7, { enabled: false, note: 'n' });

    expect(access.listDisabled).toHaveBeenCalled();
    expect(access.lookup).toHaveBeenCalledWith('maya');
    expect(access.set).toHaveBeenCalledWith(4, 7, { enabled: false, note: 'n' });
  });
});
