import { NotFoundException } from '@nestjs/common';
import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { AppStatusService } from './app-status.service';

const announcement = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    id: '6c8f1f9e-0d5b-4a5e-9d7a-1c2b3d4e5f60',
    en: 'Read-only on Sunday',
    fr: 'Lecture seule dimanche',
    severity: 'warning',
    endsAt: null,
    publishedAt: '2026-12-01T09:00:00Z',
    ...overrides,
  });

describe('AppStatusService', () => {
  const setup = (values: Record<string, string> = {}, dismissed: string | null = null, extra = {}) => {
    const userSettings = {
      findOne: jest.fn().mockResolvedValue(dismissed === null ? null : { value: dismissed }),
      upsert: jest.fn().mockResolvedValue(undefined),
    };
    const service = new AppStatusService(appSettingsWith({ values, ...extra }), userSettings as never);
    return { service, userSettings };
  };

  it('gives the announcement, maintenance and the limits in effect', async () => {
    const { service, userSettings } = setup({ announcement: announcement() }, null, { maintenance: { message: 'Back at ten' }, limits: { uploadFileMb: 2 } });

    await expect(service.status(3)).resolves.toEqual({
      announcement: expect.objectContaining({ id: '6c8f1f9e-0d5b-4a5e-9d7a-1c2b3d4e5f60', severity: 'warning', dismissed: false }),
      maintenance: { readOnly: true, message: 'Back at ten', since: '2026-12-01T09:00:00.000Z' },
      limits: expect.objectContaining({ uploadFileMb: 2, uploadVideoMb: 50 }),
    });
    expect(userSettings.findOne).toHaveBeenCalledWith({ where: { userId: 3, key: 'announcementDismissedId' } });
  });

  it('says the writer dismissed this announcement, and shows a new one again', async () => {
    const dismissed = setup({ announcement: announcement() }, '6c8f1f9e-0d5b-4a5e-9d7a-1c2b3d4e5f60');
    await expect(dismissed.service.status(3)).resolves.toEqual(expect.objectContaining({ announcement: expect.objectContaining({ dismissed: true }) }));

    const republished = setup({ announcement: announcement({ id: '11111111-2222-4333-8444-555555555555' }) }, '6c8f1f9e-0d5b-4a5e-9d7a-1c2b3d4e5f60');
    await expect(republished.service.status(3)).resolves.toEqual(
      expect.objectContaining({ announcement: expect.objectContaining({ dismissed: false }) }),
    );
  });

  it('shows no announcement past its end, and reads no dismissal then', async () => {
    const { service, userSettings } = setup({ announcement: announcement({ endsAt: '2020-01-01T00:00:00Z' }) });
    await expect(service.status(3)).resolves.toEqual(
      expect.objectContaining({ announcement: null, maintenance: { readOnly: false, message: null, since: null } }),
    );
    expect(userSettings.findOne).not.toHaveBeenCalled();
  });

  it('remembers the dismissal of the announcement shown only', async () => {
    const { service, userSettings } = setup({ announcement: announcement() });

    await expect(service.dismiss(3, '6c8f1f9e-0d5b-4a5e-9d7a-1c2b3d4e5f60')).resolves.toEqual({ id: '6c8f1f9e-0d5b-4a5e-9d7a-1c2b3d4e5f60', dismissed: true });
    expect(userSettings.upsert).toHaveBeenCalledWith(
      { userId: 3, key: 'announcementDismissedId', value: '6c8f1f9e-0d5b-4a5e-9d7a-1c2b3d4e5f60' },
      ['userId', 'key'],
    );
    await expectApiError(service.dismiss(3, '11111111-2222-4333-8444-555555555555'), NotFoundException, 'ANNOUNCEMENT_NOT_FOUND');
    await expectApiError(setup().service.dismiss(3, '6c8f1f9e-0d5b-4a5e-9d7a-1c2b3d4e5f60'), NotFoundException, 'ANNOUNCEMENT_NOT_FOUND');
  });
});
