import { BadGatewayException, BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { CloudSyncService } from './cloud-sync.service';
import { createCloudSyncTestBed, mockCloudSettings } from './cloud-sync.test-helpers';

describe('CloudSyncService', () => {
  let service: CloudSyncService;
  let settingRepository: any;
  let googleDriveProvider: any;
  let oneDriveProvider: any;

  beforeEach(async () => {
    ({ service, settingRepository, googleDriveProvider, oneDriveProvider } = await createCloudSyncTestBed());
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getAuthUrl', () => {
    it('should return auth URL for google_drive', async () => {
      googleDriveProvider.getAuthUrl.mockReturnValue('https://accounts.google.com/oauth?...');

      const result = await service.getAuthUrl('google_drive', 'http://localhost/callback', 'state123');

      expect(result).toEqual({ url: 'https://accounts.google.com/oauth?...' });
      expect(googleDriveProvider.getAuthUrl).toHaveBeenCalledWith('http://localhost/callback', 'state123');
    });

    it('should return auth URL for onedrive', async () => {
      oneDriveProvider.getAuthUrl.mockReturnValue('https://login.microsoftonline.com/oauth?...');

      const result = await service.getAuthUrl('onedrive', 'http://localhost/callback', 'state123');

      expect(result).toEqual({ url: 'https://login.microsoftonline.com/oauth?...' });
      expect(oneDriveProvider.getAuthUrl).toHaveBeenCalledWith('http://localhost/callback', 'state123');
    });

    it('should throw BadRequestException for unknown provider', async () => {
      await expectApiError(service.getAuthUrl('icloud' as any, 'http://localhost/callback', 'state'), BadRequestException, 'CLOUD_UNKNOWN_PROVIDER');
    });

    it('refuses a provider this server has no OAuth client for, instead of a sign-in link without one', async () => {
      googleDriveProvider.isConfigured.mockReturnValue(false);

      await expectApiError(
        service.getAuthUrl('google_drive', 'http://localhost/callback', 'state'),
        ServiceUnavailableException,
        'CLOUD_PROVIDER_NOT_CONFIGURED',
      );
      expect(googleDriveProvider.getAuthUrl).not.toHaveBeenCalled();
    });
  });

  describe('connect', () => {
    it('should exchange code and store tokens in one batch upsert', async () => {
      const mockTokens = {
        accessToken: 'access123',
        refreshToken: 'refresh123',
        expiresAt: Date.now() + 3600000,
      };
      googleDriveProvider.exchangeCode.mockResolvedValue(mockTokens);
      settingRepository.upsert.mockResolvedValue({});

      const result = await service.connect(1, 'google_drive', 'auth-code', 'http://localhost/callback');

      expect(result.success).toBe(true);
      expect(result.connectedAt).toBeDefined();
      expect(googleDriveProvider.exchangeCode).toHaveBeenCalledWith('auth-code', 'http://localhost/callback');
      expect(settingRepository.upsert).toHaveBeenCalledTimes(1);
      const [rows, conflictPaths] = settingRepository.upsert.mock.calls[0];
      expect(conflictPaths).toEqual(['userId', 'key']);
      expect(rows.map((row: { key: string }) => row.key)).toEqual([
        'cloud_google_drive_access_token',
        'cloud_google_drive_refresh_token',
        'cloud_google_drive_expires_at',
        'cloud_google_drive_connected_at',
      ]);
    });

    it('should throw BadRequestException for unknown provider', async () => {
      await expect(
        service.connect(1, 'icloud' as any, 'code', 'http://localhost/callback'),
      ).rejects.toThrow(BadRequestException);
    });

    it('refuses to connect a provider this server has no OAuth client for', async () => {
      googleDriveProvider.isConfigured.mockReturnValue(false);

      await expectApiError(
        service.connect(1, 'google_drive', 'code', 'http://localhost/callback'),
        ServiceUnavailableException,
        'CLOUD_PROVIDER_NOT_CONFIGURED',
      );
      expect(googleDriveProvider.exchangeCode).not.toHaveBeenCalled();
      expect(settingRepository.upsert).not.toHaveBeenCalled();
    });
  });

  describe('disconnect', () => {
    it('should clear all stored tokens in one batch delete', async () => {
      settingRepository.delete.mockResolvedValue({ affected: 4 });

      const result = await service.disconnect(1, 'google_drive');

      expect(result).toEqual({ success: true });
      expect(settingRepository.delete).toHaveBeenCalledTimes(1);
      const [{ userId, key }] = settingRepository.delete.mock.calls[0];
      expect(userId).toBe(1);
      expect(key.value).toEqual([
        'cloud_google_drive_access_token',
        'cloud_google_drive_refresh_token',
        'cloud_google_drive_expires_at',
        'cloud_google_drive_connected_at',
      ]);
    });
  });

  describe('getStatus', () => {
    it('should return connected status for providers with tokens in one query', async () => {
      mockCloudSettings(settingRepository, {
        cloud_google_drive_access_token: 'encrypted-token',
        cloud_google_drive_connected_at: '2024-01-01T00:00:00Z',
      });

      const result = await service.getStatus(1);

      expect(settingRepository.find).toHaveBeenCalledTimes(1);
      expect(result.google_drive).toEqual({ connected: true, connectedAt: '2024-01-01T00:00:00Z' });
      expect(result.onedrive).toEqual({ connected: false, connectedAt: undefined });
      expect(result.dropbox).toEqual({ connected: false, connectedAt: undefined });
    });

    it('should return disconnected for all providers when no tokens exist', async () => {
      mockCloudSettings(settingRepository, {});

      const result = await service.getStatus(1);

      expect(result.google_drive).toEqual({ connected: false, connectedAt: undefined });
      expect(result.onedrive).toEqual({ connected: false, connectedAt: undefined });
      expect(result.dropbox).toEqual({ connected: false, connectedAt: undefined });
    });
  });

  describe('token refresh', () => {
    it('should refresh expired token and retry', async () => {
      const expiredTime = String(Date.now() - 120000); // expired 2 minutes ago
      mockCloudSettings(settingRepository, {
        cloud_google_drive_access_token: service['encrypt']('old-access'),
        cloud_google_drive_refresh_token: service['encrypt']('refresh-token'),
        cloud_google_drive_expires_at: expiredTime,
      });

      googleDriveProvider.refreshAccessToken.mockResolvedValue({
        accessToken: 'new-access',
        refreshToken: 'refresh-token',
        expiresAt: Date.now() + 3600000,
      });
      settingRepository.upsert.mockResolvedValue({});

      googleDriveProvider.listFiles.mockResolvedValue([]);

      const result = await service.listFiles(1, 'google_drive');

      expect(result).toEqual([]);
      expect(googleDriveProvider.refreshAccessToken).toHaveBeenCalledWith('refresh-token');
      expect(googleDriveProvider.listFiles).toHaveBeenCalledWith('new-access');
    });

    function expiredTokens() {
      const expiredTime = String(Date.now() - 120000);
      mockCloudSettings(settingRepository, {
        cloud_google_drive_access_token: service['encrypt']('old-access'),
        cloud_google_drive_refresh_token: service['encrypt']('refresh-token'),
        cloud_google_drive_expires_at: expiredTime,
      });
      settingRepository.delete.mockResolvedValue({});
    }

    it('should clear tokens and throw when the provider refuses the refresh token', async () => {
      expiredTokens();
      googleDriveProvider.refreshAccessToken.mockRejectedValue(
        apiError(BadRequestException, 'CLOUD_CONNECTION_EXPIRED', 'Google Drive connection expired. Please reconnect.'),
      );

      await expectApiError(service.listFiles(1, 'google_drive'), BadRequestException, 'CLOUD_CONNECTION_EXPIRED');
      expect(settingRepository.delete).toHaveBeenCalled();
      expect(googleDriveProvider.listFiles).not.toHaveBeenCalled();
    });

    it.each([
      ['the provider fails', apiError(BadGatewayException, 'CLOUD_PROVIDER_FAILED')],
      ['storing the new tokens fails', new Error('database unavailable')],
    ])('keeps the connection when %s during a refresh', async (_case, failure) => {
      expiredTokens();
      googleDriveProvider.refreshAccessToken.mockRejectedValue(failure);

      await expect(service.listFiles(1, 'google_drive')).rejects.toBe(failure);
      expect(settingRepository.delete).not.toHaveBeenCalled();
    });
  });

  describe('provider failures', () => {
    it('passes a refused authorization code on as a coded error and stores nothing', async () => {
      googleDriveProvider.exchangeCode.mockRejectedValue(apiError(BadRequestException, 'CLOUD_AUTHORIZATION_REJECTED'));

      await expectApiError(
        service.connect(1, 'google_drive', 'bad-code', 'http://localhost/callback'),
        BadRequestException,
        'CLOUD_AUTHORIZATION_REJECTED',
      );
      expect(settingRepository.upsert).not.toHaveBeenCalled();
    });

    it('passes a failed file list on as a 502', async () => {
      mockCloudSettings(settingRepository, {
        cloud_google_drive_access_token: service['encrypt']('access'),
        cloud_google_drive_refresh_token: service['encrypt']('refresh'),
        cloud_google_drive_expires_at: String(Date.now() + 3600000),
      });
      googleDriveProvider.listFiles.mockRejectedValue(apiError(BadGatewayException, 'CLOUD_PROVIDER_FAILED'));

      await expectApiError(service.listFiles(1, 'google_drive'), BadGatewayException, 'CLOUD_PROVIDER_FAILED');
    });
  });

  describe('encrypt/decrypt', () => {
    it('should encrypt and decrypt values consistently', () => {
      const original = 'my-secret-token-12345';
      const encrypted = service['encrypt'](original);
      const decrypted = service['decrypt'](encrypted);

      expect(encrypted).not.toBe(original);
      expect(encrypted).toContain(':');
      expect(decrypted).toBe(original);
    });

    it('should return empty string for invalid encrypted data', () => {
      expect(service['decrypt']('invalid')).toBe('');
      expect(service['decrypt']('')).toBe('');
      expect(service['decrypt']('a:b')).toBe('');
    });
  });
});
