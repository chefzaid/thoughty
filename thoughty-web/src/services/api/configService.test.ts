import { describe, it, expect, vi, beforeEach, afterEach, Mock } from 'vitest';
import { createConfigService } from './configService';
import type { Config } from '../../types';

describe('configService', () => {
  let mockAuthFetch: Mock;
  let service: ReturnType<typeof createConfigService>;

  const mockConfig: Config = {
    theme: 'dark',
    language: 'en',
    maxPinnedEntries: 3,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // The writer's clock a second before the new year, so the day and year the service reads are known
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 31, 23, 59, 59) });
    mockAuthFetch = vi.fn();
    service = createConfigService(mockAuthFetch);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('fetchConfig', () => {
    it('returns config on successful fetch', async () => {
      mockAuthFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockConfig),
      });

      const result = await service.fetchConfig();

      expect(result).toEqual(mockConfig);
      expect(mockAuthFetch).toHaveBeenCalledWith('/api/config');
    });

    it('turns the API\'s true/false text into the on/off preferences the app reads', async () => {
      mockAuthFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ theme: 'light', maxPinnedEntries: '5', readDates: 'false', highContrast: 'true', streakCard: 'false', quietMode: 'true', comfortReads: 'false', entryLocation: 'true', memoirSimpleMode: 'true', lifeTracking: 'true', onboardingDone: 'false' }),
      });

      expect(await service.fetchConfig()).toEqual({ theme: 'light', maxPinnedEntries: '5', readDates: false, highContrast: true, streakCard: false, quietMode: true, comfortReads: false, entryLocation: true, memoirSimpleMode: true, lifeTracking: true, onboardingDone: false });
    });

    it('returns null when response is not ok', async () => {
      mockAuthFetch.mockResolvedValue({
        ok: false,
        json: () => Promise.resolve({ error: 'Unauthorized' }),
      });

      const result = await service.fetchConfig();

      expect(result).toBeNull();
    });

    it('returns null when response is null', async () => {
      mockAuthFetch.mockResolvedValue(null);

      const result = await service.fetchConfig();

      expect(result).toBeNull();
    });

    it('returns null on error', async () => {
      mockAuthFetch.mockRejectedValue(new Error('Network error'));
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const result = await service.fetchConfig();

      expect(result).toBeNull();
      expect(consoleSpy).toHaveBeenCalledWith('Error fetching config:', expect.any(Error));
      consoleSpy.mockRestore();
    });
  });

  describe('updateConfig', () => {
    it('returns true on successful update', async () => {
      mockAuthFetch.mockResolvedValue({ ok: true });

      const result = await service.updateConfig(mockConfig);

      expect(result).toBe(true);
      expect(mockAuthFetch).toHaveBeenCalledWith('/api/config', {
        method: 'POST',
        body: JSON.stringify(mockConfig),
      });
    });

    it('returns false when response is not ok', async () => {
      mockAuthFetch.mockResolvedValue({ ok: false });

      const result = await service.updateConfig(mockConfig);

      expect(result).toBe(false);
    });

    it('returns false when response is null', async () => {
      mockAuthFetch.mockResolvedValue(null);

      const result = await service.updateConfig(mockConfig);

      expect(result).toBe(false);
    });

    it('returns false on error', async () => {
      mockAuthFetch.mockRejectedValue(new Error('Network error'));
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const result = await service.updateConfig(mockConfig);

      expect(result).toBe(false);
      consoleSpy.mockRestore();
    });
  });

  describe('fetchFeatureFlags', () => {
    it('returns feature flags on successful fetch', async () => {
      mockAuthFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ ai: true, betaFeed: false }),
      });

      const result = await service.fetchFeatureFlags();

      expect(result).toEqual({ ai: true, betaFeed: false });
      expect(mockAuthFetch).toHaveBeenCalledWith('/api/config/feature-flags');
    });

    it('returns null when the flags cannot be read, so the app keeps the flags it has', async () => {
      mockAuthFetch.mockResolvedValue({ ok: false });
      await expect(service.fetchFeatureFlags()).resolves.toBeNull();

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockAuthFetch.mockRejectedValue(new Error('offline'));
      await expect(service.fetchFeatureFlags()).resolves.toBeNull();
      consoleSpy.mockRestore();
    });
  });

  describe('fetchProfileStats', () => {
    it('returns profile stats on successful fetch', async () => {
      const mockStatsResponse = {
        totalThoughts: 150,
        thoughtsPerYear: { '2022': 30, '2023': 50, '2024': 70 },
        thoughtsPerTag: { 'tag1': 40, 'tag2': 60, 'tag3': 50 },
      };
      mockAuthFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockStatsResponse),
      });

      const result = await service.fetchProfileStats();

      expect(result).toEqual({
        totalEntries: 150,
        uniqueTags: 3,
        firstEntryYear: 2022,
      });
      expect(mockAuthFetch).toHaveBeenCalledWith('/api/stats?today=2026-12-31');
    });

    it('handles empty years - uses current year', async () => {
      mockAuthFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          totalThoughts: 0,
          thoughtsPerYear: {},
          thoughtsPerTag: {},
        }),
      });

      const result = await service.fetchProfileStats();

      expect(result).toEqual({
        totalEntries: 0,
        uniqueTags: 0,
        firstEntryYear: 2026,
      });
    });

    it('handles missing data in response', async () => {
      mockAuthFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });

      const result = await service.fetchProfileStats();

      expect(result).toEqual({
        totalEntries: 0,
        uniqueTags: 0,
        firstEntryYear: 2026,
      });
    });

    it('returns null when response is not ok', async () => {
      mockAuthFetch.mockResolvedValue({
        ok: false,
        json: () => Promise.resolve({}),
      });

      const result = await service.fetchProfileStats();

      expect(result).toBeNull();
    });

    it('returns null when response is null', async () => {
      mockAuthFetch.mockResolvedValue(null);

      const result = await service.fetchProfileStats();

      expect(result).toBeNull();
    });

    it('returns null on error', async () => {
      mockAuthFetch.mockRejectedValue(new Error('Network error'));
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const result = await service.fetchProfileStats();

      expect(result).toBeNull();
      consoleSpy.mockRestore();
    });
  });

  describe('downloadUserData', () => {
    it('downloads user data and triggers file download', async () => {
      const mockBlob = new Blob(['{}'], { type: 'application/json' });
      const mockUrl = 'blob:http://localhost/test';
      vi.spyOn(URL, 'createObjectURL').mockReturnValue(mockUrl);
      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

      const mockAnchor = document.createElement('a');
      vi.spyOn(mockAnchor, 'click').mockImplementation(() => {});
      vi.spyOn(document, 'createElement').mockReturnValue(mockAnchor);


      mockAuthFetch.mockResolvedValue({
        ok: true,
        blob: () => Promise.resolve(mockBlob),
        headers: new Headers({ 'Content-Disposition': 'attachment; filename="thoughty_data_2024-01-01.json"' }),
      });

      const result = await service.downloadUserData();

      expect(result).toBe(true);
      // The file is named after the writer's own day
      expect(mockAuthFetch).toHaveBeenCalledWith('/api/config/download-data?today=2026-12-31');
      expect(mockAnchor.download).toBe('thoughty_data_2024-01-01.json');
      expect(mockAnchor.click).toHaveBeenCalled();
      expect(mockAnchor.isConnected).toBe(false);
      expect(URL.revokeObjectURL).toHaveBeenCalledWith(mockUrl);
    });

    it('returns false when response is not ok', async () => {
      mockAuthFetch.mockResolvedValue({ ok: false });

      const result = await service.downloadUserData();

      expect(result).toBe(false);
    });

    it('returns false on error', async () => {
      mockAuthFetch.mockRejectedValue(new Error('Network error'));
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const result = await service.downloadUserData();

      expect(result).toBe(false);
      consoleSpy.mockRestore();
    });
  });
});
