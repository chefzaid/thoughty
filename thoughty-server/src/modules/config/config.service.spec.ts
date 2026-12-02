import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService, isExportableSettingKey } from './config.service';
import { Setting } from '@/database/entities';

describe('ConfigService', () => {
  let service: ConfigService;
  let settingRepository: any;

  beforeEach(async () => {
    settingRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
      upsert: jest.fn(),
      delete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConfigService,
        { provide: getRepositoryToken(Setting), useValue: settingRepository },
      ],
    }).compile();

    service = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getConfig', () => {
    it('should return default config when no settings exist', async () => {
      settingRepository.find.mockResolvedValue([]);

      const result = await service.getConfig(1);

      expect(result).toEqual({
        theme: 'dark',
        name: 'User',
        fontFamily: 'system',
        fontSize: '16',
        lineSpacing: 'normal',
        letterSpacing: 'normal',
        highContrast: 'false',
        quietMode: 'false',
        entryLocation: 'false',
        memoirSimpleMode: 'false',
        onboardingDone: 'false',
        maxPinnedEntries: '3',
        defaultVisibility: 'private',
        defaultCommentPolicy: 'everyone',
        language: 'en',
        autoTagMaxTags: '0',
        subscriptionPlan: 'free',
        paymentMethodLabel: '',
      });
    });

    it('should merge user settings with defaults', async () => {
      settingRepository.find.mockResolvedValue([
        { key: 'theme', value: 'light' },
        { key: 'name', value: 'John Doe' },
      ]);

      const result = await service.getConfig(1);

      expect(result.theme).toBe('light');
      expect(result.name).toBe('John Doe');
      expect(result.fontFamily).toBe('system');
      expect(result.fontSize).toBe('16');
      expect(result.lineSpacing).toBe('normal');
      expect(result.letterSpacing).toBe('normal');
      expect(result.highContrast).toBe('false');
      expect(result.language).toBe('en'); // default
      expect(result.autoTagMaxTags).toBe('0');
      expect(result.quietMode).toBe('false'); // off by default
      expect(result.memoirSimpleMode).toBe('false'); // off by default
      expect(result.onboardingDone).toBe('false'); // a new account is asked what it is here for
    });

    it('should override all defaults when all settings exist', async () => {
      settingRepository.find.mockResolvedValue([
        { key: 'theme', value: 'light' },
        { key: 'name', value: 'Jane Doe' },
        { key: 'fontFamily', value: 'serif' },
        { key: 'fontSize', value: '18' },
        { key: 'lineSpacing', value: 'loose' },
        { key: 'letterSpacing', value: 'wide' },
        { key: 'highContrast', value: 'true' },
        { key: 'quietMode', value: 'true' },
        { key: 'entryLocation', value: 'true' },
        { key: 'memoirSimpleMode', value: 'true' },
        { key: 'onboardingDone', value: 'true' },
        { key: 'defaultVisibility', value: 'public' },
        { key: 'defaultCommentPolicy', value: 'followers' },
        { key: 'language', value: 'fr' },
        { key: 'autoTagMaxTags', value: '4' },
      ]);

      const result = await service.getConfig(1);

      expect(result).toEqual({
        theme: 'light',
        name: 'Jane Doe',
        fontFamily: 'serif',
        fontSize: '18',
        lineSpacing: 'loose',
        letterSpacing: 'wide',
        highContrast: 'true',
        quietMode: 'true',
        entryLocation: 'true',
        memoirSimpleMode: 'true',
        onboardingDone: 'true',
        maxPinnedEntries: '3',
        defaultVisibility: 'public',
        defaultCommentPolicy: 'followers',
        language: 'fr',
        autoTagMaxTags: '4',
        subscriptionPlan: 'free',
        paymentMethodLabel: '',
      });
    });

    it('returns only user preferences, never cloud tokens, sync state, or unknown keys', async () => {
      settingRepository.find.mockResolvedValue([
        { key: 'theme', value: 'light' },
        { key: 'tagMetadata', value: '{"work":{"color":"#ff0000"}}' },
        { key: 'customSetting', value: 'customValue' },
        { key: 'cloud_google_drive_access_token', value: 'iv:tag:ciphertext' },
        { key: 'cloud_google_drive_refresh_token', value: 'iv:tag:ciphertext' },
        { key: 'cloud_dropbox_last_sync_hash', value: 'abc' },
        { key: 'cloud_onedrive_sync_enabled', value: 'true' },
        { key: 'io_dateFormat', value: 'YYYY-MM-DD' },
      ]);

      const result = await service.getConfig(1);

      expect(result.theme).toBe('light');
      expect(result.tagMetadata).toBe('{"work":{"color":"#ff0000"}}');
      expect(Object.keys(result).filter((key) => /^(cloud_|io_|custom)/.test(key))).toEqual([]);
    });

    it('falls back to defaults for stored values the preferences form would refuse', async () => {
      settingRepository.find.mockResolvedValue([
        { key: 'theme', value: 'purple' },
        { key: 'language', value: 'es' },
        { key: 'fontColor', value: 'red' },
        { key: 'lineSpacing', value: '3' },
        { key: 'letterSpacing', value: 'huge' },
        { key: 'name', value: 'Kept' },
      ]);

      const result = await service.getConfig(1);

      expect(result.theme).toBe('dark');
      expect(result.language).toBe('en');
      expect(result.fontColor).toBeUndefined();
      expect(result.lineSpacing).toBe('normal');
      expect(result.letterSpacing).toBe('normal');
      expect(result.name).toBe('Kept');
    });

    it('reads templates saved before names were limited within the limit, and leaves out a value that is no list', async () => {
      const template = { id: 'custom-1', name: 'n'.repeat(140), content: 'Text', tags: [], visibility: 'private', format: 'plain' };
      settingRepository.find.mockResolvedValue([{ key: 'entryTemplates', value: JSON.stringify([template]) }]);

      const result = await service.getConfig(1);

      expect(JSON.parse(result.entryTemplates)).toEqual([{ ...template, name: 'n'.repeat(100) }]);

      settingRepository.find.mockResolvedValue([{ key: 'entryTemplates', value: 'not json' }]);
      expect((await service.getConfig(1)).entryTemplates).toBeUndefined();
    });

    it('never exposes encrypted credentials in general configuration', async () => {
      settingRepository.find.mockResolvedValue([
        { key: 'theme', value: 'light' },
        { key: 'openRouterApiKey', value: 'encrypted-secret' },
      ]);

      const result = await service.getConfig(1);

      expect(result.theme).toBe('light');
      expect(result.openRouterApiKey).toBeUndefined();
    });
  });

  describe('updateConfig', () => {
    it('should update single setting', async () => {
      settingRepository.upsert.mockResolvedValue({});

      const result = await service.updateConfig(1, { theme: 'light' });

      expect(result.success).toBe(true);
      expect(settingRepository.upsert).toHaveBeenCalledWith(
        { userId: 1, key: 'theme', value: 'light' },
        ['userId', 'key'],
      );
    });

    it('should update multiple settings', async () => {
      settingRepository.upsert.mockResolvedValue({});

      const result = await service.updateConfig(1, {
        theme: 'light',
        name: 'New Name',
        maxPinnedEntries: '5',
      });

      expect(result.success).toBe(true);
      expect(settingRepository.upsert).toHaveBeenCalledTimes(3);
    });

    it('should convert non-string values to strings', async () => {
      settingRepository.upsert.mockResolvedValue({});

      await service.updateConfig(1, {
        maxPinnedEntries: '50',
      });

      expect(settingRepository.upsert).toHaveBeenCalledWith(
        { userId: 1, key: 'maxPinnedEntries', value: '50' },
        ['userId', 'key'],
      );
    });

    it('keeps the default visibility private for a writer out of the public feed, public for one in it', async () => {
      settingRepository.upsert.mockResolvedValue({});
      settingRepository.query = jest.fn().mockResolvedValue([{}]);

      await service.updateConfig(1, { defaultVisibility: 'public', theme: 'light' });
      expect(settingRepository.query).toHaveBeenCalledWith(expect.stringContaining('public_feed = false'), [1]);
      expect(settingRepository.upsert).toHaveBeenCalledWith({ userId: 1, key: 'defaultVisibility', value: 'private' }, ['userId', 'key']);
      expect(settingRepository.upsert).toHaveBeenCalledWith({ userId: 1, key: 'theme', value: 'light' }, ['userId', 'key']);

      settingRepository.query.mockResolvedValue([]);
      await service.updateConfig(1, { defaultVisibility: 'public' });
      expect(settingRepository.upsert).toHaveBeenLastCalledWith({ userId: 1, key: 'defaultVisibility', value: 'public' }, ['userId', 'key']);
    });

    it('should handle empty config object', async () => {
      const result = await service.updateConfig(1, {});

      expect(result.success).toBe(true);
      expect(settingRepository.upsert).not.toHaveBeenCalled();
    });

    it.each(['openRouterApiKey', 'cloud_google_drive_access_token', 'io_dateFormat', 'customSetting'])(
      'refuses to write the reserved or unknown setting %s and writes nothing',
      async (key) => {
        await expect(
          service.updateConfig(1, { theme: 'light', [key]: 'value' } as never),
        ).rejects.toThrow(BadRequestException);
        expect(settingRepository.upsert).not.toHaveBeenCalled();
      },
    );

    it('checks entry templates before saving anything', async () => {
      const name = 'n'.repeat(101);
      const raw = JSON.stringify([{ id: 'custom-1', name, content: 'Text', tags: [], visibility: 'private', format: 'plain' }]);

      await expect(service.updateConfig(1, { theme: 'light', entryTemplates: raw })).rejects.toMatchObject({
        response: expect.objectContaining({ statusCode: 400, code: 'ENTRY_TEMPLATE_NAME_TOO_LONG' }),
      });
      await expect(service.updateConfig(1, { entryTemplates: '[{"name":"x"}]' })).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'ENTRY_TEMPLATES_INVALID' }),
      });
      expect(settingRepository.upsert).not.toHaveBeenCalled();

      await service.updateConfig(1, { entryTemplates: raw.replace(name, 'Evening wins') });
      expect(settingRepository.upsert).toHaveBeenCalledTimes(1);
    });

    it('skips preferences left undefined', async () => {
      await service.updateConfig(1, { theme: 'light', name: undefined });

      expect(settingRepository.upsert).toHaveBeenCalledTimes(1);
    });
  });

  describe('getDecryptedConfig', () => {
    it('should return empty string for non-existent key', async () => {
      settingRepository.findOne.mockResolvedValue(null);

      const result = await service.getDecryptedConfig(1, 'openRouterModel');
      expect(result).toBe('');
    });

    it('encrypts sensitive values at rest and decrypts them on dedicated reads', async () => {
      let storedValue = '';
      settingRepository.upsert.mockImplementation(async (value: { value: string }) => {
        storedValue = value.value;
      });
      settingRepository.findOne.mockImplementation(async () => ({ value: storedValue }));

      await service.setEncryptedConfig(1, 'openRouterApiKey', 'sk-or-v1-personal-secret');

      expect(storedValue).not.toContain('sk-or-v1-personal-secret');
      await expect(service.getDecryptedConfig(1, 'openRouterApiKey')).resolves.toBe(
        'sk-or-v1-personal-secret',
      );
    });

    it('returns an empty value when encrypted data is corrupted', async () => {
      settingRepository.findOne.mockResolvedValue({ value: 'not-valid-ciphertext' });

      await expect(service.getDecryptedConfig(1, 'openRouterApiKey')).resolves.toBe('');
    });
  });

  it('exports the announcement a writer dismissed, but no internal setting', () => {
    expect(isExportableSettingKey('announcementDismissedId')).toBe(true);
    expect(isExportableSettingKey('aiAccessDisabledAt')).toBe(false);
    expect(isExportableSettingKey('openRouterApiKey')).toBe(false);
  });
});
