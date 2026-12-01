import { GUARDS_METADATA } from '@nestjs/common/constants';
import { MAINTENANCE_EXEMPT_KEY, RATE_LIMITS } from '@/common';
import { AdminGuard } from '@/modules/moderation/admin.guard';
import { AdminSettingsController } from './admin-settings.controller';

describe('AdminSettingsController', () => {
  const user = { userId: 4 };
  const settings = {
    get: jest.fn(),
    publishAnnouncement: jest.fn(),
    unpublishAnnouncement: jest.fn(),
    setMaintenance: jest.fn(),
    setLimit: jest.fn(),
    resetLimit: jest.fn(),
  };
  const controller = new AdminSettingsController(settings as never);

  afterEach(() => jest.clearAllMocks());

  it('guards every route with AdminGuard, keeps them open during maintenance, and limits its writes', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, AdminSettingsController)).toEqual([AdminGuard]);
    expect(Reflect.getMetadata(MAINTENANCE_EXEMPT_KEY, AdminSettingsController)).toBe(true);
    for (const write of [
      controller.publishAnnouncement,
      controller.unpublishAnnouncement,
      controller.setMaintenance,
      controller.setLimit,
      controller.resetLimit,
    ]) {
      expect(Reflect.getMetadata('THROTTLER:LIMITdefault', write)).toBe(RATE_LIMITS.adminWrite.limit);
    }
  });

  it('changes each setting as the admin signed in, with their note', async () => {
    const announcement = { en: 'Hi', fr: '', note: 'n' };
    await controller.get();
    await controller.publishAnnouncement(user as never, announcement);
    await controller.unpublishAnnouncement(user as never, { note: 'done' });
    await controller.setMaintenance(user as never, { readOnly: true, message: 'Back soon' });
    await controller.setLimit(user as never, { key: 'pushDevices' }, { value: 3, note: 'costs' });
    await controller.resetLimit(user as never, { key: 'pushDevices' }, {});

    expect(settings.get).toHaveBeenCalled();
    expect(settings.publishAnnouncement).toHaveBeenCalledWith(4, announcement);
    expect(settings.unpublishAnnouncement).toHaveBeenCalledWith(4, 'done');
    expect(settings.setMaintenance).toHaveBeenCalledWith(4, { readOnly: true, message: 'Back soon' });
    expect(settings.setLimit).toHaveBeenCalledWith(4, 'pushDevices', 3, 'costs');
    expect(settings.resetLimit).toHaveBeenCalledWith(4, 'pushDevices', undefined);
  });
});
