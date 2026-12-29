import { BadRequestException } from '@nestjs/common';
import { CloudSyncService } from './cloud-sync.service';
import { createCloudSyncTestBed, mockCloudSettings } from './cloud-sync.test-helpers';

describe('CloudSyncService', () => {
  let service: CloudSyncService;
  let settingRepository: any;
  let ioService: any;
  let googleDriveProvider: any;

  beforeEach(async () => {
    ({ service, settingRepository, ioService, googleDriveProvider } = await createCloudSyncTestBed());
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getSyncSchedules', () => {
    it('should return schedule config for all providers in a single query', async () => {
      mockCloudSettings(settingRepository, {
        cloud_google_drive_sync_enabled: 'true',
        cloud_google_drive_sync_frequency: 'daily',
        cloud_google_drive_sync_format: 'json',
        cloud_google_drive_sync_diary_id: '5',
        cloud_google_drive_sync_include_visibility: 'true',
        cloud_google_drive_sync_time_zone: 'Pacific/Kiritimati',
        cloud_google_drive_last_sync_at: '2024-06-01T00:00:00Z',
        cloud_google_drive_last_sync_hash: 'abc123',
      });

      const result = await service.getSyncSchedules(1);

      expect(settingRepository.find).toHaveBeenCalledTimes(1);
      expect(result.google_drive.enabled).toBe(true);
      expect(result.google_drive.frequency).toBe('daily');
      expect(result.google_drive.format).toBe('json');
      expect(result.google_drive.diaryId).toBe(5);
      expect(result.google_drive.includeVisibility).toBe(true);
      expect(result.google_drive.timeZone).toBe('Pacific/Kiritimati');
      expect(result.google_drive.lastSyncAt).toBe('2024-06-01T00:00:00Z');
      expect(result.google_drive.lastSyncHash).toBe('abc123');
      expect(result.google_drive.nextSyncAt).toBeDefined();
      expect(result.onedrive.enabled).toBe(false);
      expect(result.onedrive.timeZone).toBeUndefined();
      expect(result.dropbox.enabled).toBe(false);
    });

    it('should return disabled schedule when no settings exist', async () => {
      mockCloudSettings(settingRepository, {});

      const result = await service.getSyncSchedules(1);

      expect(result.google_drive.enabled).toBe(false);
      expect(result.onedrive.enabled).toBe(false);
      expect(result.dropbox.enabled).toBe(false);
    });

    it('should compute nextSyncAt from lastSyncAt and frequency', async () => {
      const lastSync = new Date('2024-06-01T12:00:00Z');
      mockCloudSettings(settingRepository, {
        cloud_google_drive_sync_enabled: 'true',
        cloud_google_drive_sync_frequency: 'every_6h',
        cloud_google_drive_last_sync_at: lastSync.toISOString(),
      });

      const result = await service.getSyncSchedules(1);
      const expected = new Date(lastSync.getTime() + 6 * 60 * 60 * 1000).toISOString();
      expect(result.google_drive.nextSyncAt).toBe(expected);
    });
  });

  describe('setSyncSchedule', () => {
    it('should save schedule settings in one batch upsert when provider is connected', async () => {
      settingRepository.findOne.mockResolvedValue({ value: 'encrypted-token' });
      settingRepository.upsert.mockResolvedValue({});

      const result = await service.setSyncSchedule(1, 'google_drive', 'daily', 'Pacific/Pago_Pago', 'json', 5, true);

      expect(result).toEqual({ success: true });
      expect(settingRepository.upsert).toHaveBeenCalledTimes(1);
      expect(settingRepository.upsert).toHaveBeenCalledWith(
        expect.arrayContaining([
          { userId: 1, key: 'cloud_google_drive_sync_time_zone', value: 'Pacific/Pago_Pago' },
          { userId: 1, key: 'cloud_google_drive_sync_enabled', value: 'true' },
          { userId: 1, key: 'cloud_google_drive_sync_frequency', value: 'daily' },
          { userId: 1, key: 'cloud_google_drive_sync_format', value: 'json' },
          { userId: 1, key: 'cloud_google_drive_sync_diary_id', value: '5' },
          { userId: 1, key: 'cloud_google_drive_sync_include_visibility', value: 'true' },
        ]),
        ['userId', 'key'],
      );
    });

    it('should throw when provider is not connected', async () => {
      settingRepository.findOne.mockResolvedValue(null);

      await expect(
        service.setSyncSchedule(1, 'google_drive', 'daily', 'Europe/Paris'),
      ).rejects.toThrow(BadRequestException);
    });

    it('refuses a time zone that is not an IANA zone, before reading anything', async () => {
      settingRepository.findOne.mockResolvedValue({ value: 'encrypted-token' });

      await expect(service.setSyncSchedule(1, 'google_drive', 'daily', 'Mars/Olympus_Mons')).rejects.toMatchObject({
        response: { code: 'VALIDATION_FAILED', message: 'Unknown time zone' },
      });
      expect(settingRepository.findOne).not.toHaveBeenCalled();
      expect(settingRepository.upsert).not.toHaveBeenCalled();
    });
  });

  describe('deleteSyncSchedule', () => {
    it('should delete all schedule settings in one batch delete', async () => {
      settingRepository.delete.mockResolvedValue({ affected: 8 });

      const result = await service.deleteSyncSchedule(1, 'google_drive');

      expect(result).toEqual({ success: true });
      expect(settingRepository.delete).toHaveBeenCalledTimes(1);
      const [{ userId, key }] = settingRepository.delete.mock.calls[0];
      expect(userId).toBe(1);
      expect(key.value).toEqual(
        expect.arrayContaining([
          'cloud_google_drive_sync_time_zone',
          'cloud_google_drive_sync_enabled',
          'cloud_google_drive_last_sync_hash',
        ]),
      );
      expect(key.value).toHaveLength(8);
    });
  });

  describe('executeDiffSync', () => {
    it('should upload when content hash differs from stored hash', async () => {
      const futureExpiry = String(Date.now() + 3600000);
      mockCloudSettings(settingRepository, {
        cloud_google_drive_sync_format: 'txt',
        cloud_google_drive_last_sync_hash: 'old-hash',
        cloud_google_drive_access_token: service['encrypt']('access-token'),
        cloud_google_drive_refresh_token: service['encrypt']('refresh-token'),
        cloud_google_drive_expires_at: futureExpiry,
      });

      ioService.export.mockResolvedValue({
        content: 'new content',
        filename: 'thoughty_export.txt',
        contentType: 'text/plain',
      });

      const mockFile = { id: '1', name: 'thoughty_export.txt', size: 11, modifiedAt: '2024-01-01' };
      googleDriveProvider.uploadFile.mockResolvedValue(mockFile);
      settingRepository.upsert.mockResolvedValue({});

      const result = await service.executeDiffSync(1, 'google_drive');

      expect(result.synced).toBe(true);
      expect(result.message).toBe('Sync completed successfully');
      expect(result.file).toEqual(mockFile);
      expect(googleDriveProvider.uploadFile).toHaveBeenCalled();
      // A schedule saved without a time zone names the worker's files by the UTC day
      expect(ioService.export).toHaveBeenCalledWith(1, undefined, false, expect.any(String), new Date().toISOString().slice(0, 10));
    });

    it('should skip upload when content hash matches stored hash', async () => {
      const { createHash } = await import('node:crypto');
      const content = 'same content';
      const contentHash = createHash('sha256').update(content).digest('hex');

      mockCloudSettings(settingRepository, {
        cloud_google_drive_sync_format: 'txt',
        cloud_google_drive_last_sync_hash: contentHash,
      });

      ioService.export.mockResolvedValue({
        content,
        filename: 'thoughty_export.txt',
        contentType: 'text/plain',
      });
      settingRepository.upsert.mockResolvedValue({});

      const result = await service.executeDiffSync(1, 'google_drive');

      expect(result.synced).toBe(false);
      expect(result.message).toBe('No changes detected since last sync');
      expect(googleDriveProvider.uploadFile).not.toHaveBeenCalled();
    });

    it('should upload when no previous hash exists', async () => {
      const futureExpiry = String(Date.now() + 3600000);
      mockCloudSettings(settingRepository, {
        cloud_google_drive_access_token: service['encrypt']('access-token'),
        cloud_google_drive_refresh_token: service['encrypt']('refresh-token'),
        cloud_google_drive_expires_at: futureExpiry,
      });

      ioService.export.mockResolvedValue({
        content: 'first sync content',
        filename: 'thoughty_export.txt',
        contentType: 'text/plain',
      });

      const mockFile = { id: '1', name: 'thoughty_export.txt', size: 18, modifiedAt: '2024-01-01' };
      googleDriveProvider.uploadFile.mockResolvedValue(mockFile);
      settingRepository.upsert.mockResolvedValue({});

      const result = await service.executeDiffSync(1, 'google_drive', '2026-11-01');

      expect(result.synced).toBe(true);
      expect(result.file).toEqual(mockFile);
      // Sync now names the file after the writer's day
      expect(ioService.export).toHaveBeenCalledWith(1, undefined, false, 'txt', '2026-11-01');
    });
  });

  describe('executeDiffSync on a schedule saved with a time zone', () => {
    // 10:30 UTC on 31 October: already 00:30 on 1 November in Kiritimati (UTC+14), still 23:30 on
    // 30 October in Pago Pago (UTC-11).
    const NOW = new Date('2026-10-31T10:30:00.000Z');

    function scheduleIn(timeZone: string | null) {
      mockCloudSettings(settingRepository, {
        cloud_google_drive_sync_time_zone: timeZone,
        cloud_google_drive_access_token: service['encrypt']('access-token'),
        cloud_google_drive_refresh_token: service['encrypt']('refresh-token'),
        cloud_google_drive_expires_at: String(NOW.getTime() + 3600000),
      });
      ioService.export.mockResolvedValue({ content: 'entries', filename: 'thoughty_all_diaries.txt', contentType: 'text/plain' });
      googleDriveProvider.uploadFile.mockResolvedValue({ id: '1', name: 'thoughty_all_diaries.txt', size: 7, modifiedAt: NOW.toISOString() });
      settingRepository.upsert.mockResolvedValue({});
    }

    beforeEach(() => {
      jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'setImmediate'] });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it.each([
      ['Pacific/Kiritimati', '2026-11-01'],
      ['Pacific/Pago_Pago', '2026-10-30'],
      [null, '2026-10-31'],
      ['Mars/Olympus_Mons', '2026-10-31'],
    ])('names the worker’s file after the day in %s (%s)', async (timeZone, day) => {
      scheduleIn(timeZone);

      const result = await service.executeDiffSync(1, 'google_drive');

      expect(result.synced).toBe(true);
      expect(ioService.export).toHaveBeenCalledWith(1, undefined, false, 'txt', day);
    });

    it('lets the day sent with Sync now name the file over the schedule’s time zone', async () => {
      scheduleIn('Pacific/Kiritimati');

      await service.executeDiffSync(1, 'google_drive', '2026-10-31');

      expect(ioService.export).toHaveBeenCalledWith(1, undefined, false, 'txt', '2026-10-31');
    });
  });

  describe('checkSyncDue', () => {
    it('should return true when sync is overdue', async () => {
      const pastTime = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(); // 25 hours ago
      mockCloudSettings(settingRepository, {
        cloud_google_drive_sync_enabled: 'true',
        cloud_google_drive_sync_frequency: 'daily',
        cloud_google_drive_last_sync_at: pastTime,
      });

      const result = await service.checkSyncDue(1, 'google_drive');
      expect(result).toBe(true);
    });

    it('should return false when sync is not yet due', async () => {
      const recentTime = new Date(Date.now() - 1000).toISOString(); // 1 second ago
      mockCloudSettings(settingRepository, {
        cloud_google_drive_sync_enabled: 'true',
        cloud_google_drive_sync_frequency: 'daily',
        cloud_google_drive_last_sync_at: recentTime,
      });

      const result = await service.checkSyncDue(1, 'google_drive');
      expect(result).toBe(false);
    });

    it('should return true when never synced', async () => {
      mockCloudSettings(settingRepository, {
        cloud_google_drive_sync_enabled: 'true',
        cloud_google_drive_sync_frequency: 'daily',
      });

      const result = await service.checkSyncDue(1, 'google_drive');
      expect(result).toBe(true);
    });

    it('should return false when schedule is disabled', async () => {
      mockCloudSettings(settingRepository, {
        cloud_google_drive_sync_enabled: 'false',
      });

      const result = await service.checkSyncDue(1, 'google_drive');
      expect(result).toBe(false);
    });
  });
});
