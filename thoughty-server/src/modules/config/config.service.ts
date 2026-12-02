import { BadRequestException, Injectable } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { Setting } from '@/database/entities';
import { UpdateConfigDto, USER_CONFIG_KEYS } from './dto/config.dto';
import { assertValidEntryTemplates, readableEntryTemplates } from './entry-templates';
import { isOutOfPublicFeed } from '@/common/entry-audience';

export const OPENROUTER_API_KEY_SETTING = 'openRouterApiKey';
export const SENSITIVE_CONFIG_KEYS = new Set([OPENROUTER_API_KEY_SETTING]);
/**
 * When an admin turned AI off for the writer (an ISO date), absent while AI is on for them. Set and cleared only from
 * Admin › AI access: like every key `USER_CONFIG_KEYS` does not list, `POST /api/config` refuses it and
 * `GET /api/config` leaves it out.
 */
export const AI_ACCESS_DISABLED_SETTING = 'aiAccessDisabledAt';

/**
 * The id of the last announcement the writer dismissed (Admin › App settings publishes them). A new publication has a
 * new id, so it shows again. Only `PUT /api/app-status/announcement/dismissal` writes it: `POST /api/config` refuses
 * it and `GET /api/config` leaves it out, like every key `USER_CONFIG_KEYS` does not list; the data download has it.
 */
export const ANNOUNCEMENT_DISMISSED_SETTING = 'announcementDismissedId';

/**
 * Cloud sync settings a personal data export may list: whether and when a provider was connected
 * and how syncing is set up. Its tokens, token expiry, and last content hash never leave the server.
 */
const EXPORTABLE_CLOUD_SETTING =
  /^cloud_(google_drive|onedrive|dropbox)_(connected_at|sync_enabled|sync_frequency|sync_format|sync_diary_id|sync_include_visibility|sync_time_zone|last_sync_at)$/;

/** Settings a personal data export includes: preferences, export format, cloud sync setup, the dismissed announcement. */
export function isExportableSettingKey(key: string): boolean {
  return (
    USER_CONFIG_KEYS.has(key) ||
    key.startsWith('io_') ||
    EXPORTABLE_CLOUD_SETTING.test(key) ||
    key === ANNOUNCEMENT_DISMISSED_SETTING
  );
}

const ENCRYPTION_ALGORITHM = 'aes-256-gcm';

const DEFAULT_SETTINGS: Record<string, string> = {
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
};

@Injectable()
export class ConfigService {
  private readonly encryptionKey: Buffer;

  constructor(
    @InjectRepository(Setting)
    private readonly settingRepository: Repository<Setting>,
  ) {
    const secret =
      process.env.CONFIG_ENCRYPTION_SECRET ||
      (process.env.NODE_ENV === 'production' ? '' : 'thoughty-development-config-secret');
    if (!secret) {
      throw new Error('CONFIG_ENCRYPTION_SECRET is required in production');
    }
    this.encryptionKey = scryptSync(secret, 'thoughty-config-v1', 32);
  }

  async getConfig(userId: number): Promise<Record<string, string>> {
    const settings = await this.settingRepository.find({
      where: { userId },
    });

    const config: Record<string, string> = { ...DEFAULT_SETTINGS };
    for (const setting of settings) {
      // Credentials, cloud tokens, and sync state are internal; only preferences are returned
      if (!USER_CONFIG_KEYS.has(setting.key)) continue;
      config[setting.key] = setting.value;
    }

    // Templates saved before their names were limited read within the limit, so saving them back passes.
    if (config.entryTemplates !== undefined) {
      const readable = readableEntryTemplates(config.entryTemplates);
      if (readable === undefined) delete config.entryTemplates;
      else config.entryTemplates = readable;
    }

    // A value stored before preferences were validated falls back to its default, so the web
    // can always send the configuration it was given back unchanged.
    for (const error of validateSync(plainToInstance(UpdateConfigDto, config))) {
      if (error.property in DEFAULT_SETTINGS) {
        config[error.property] = DEFAULT_SETTINGS[error.property];
      } else {
        delete config[error.property];
      }
    }

    return config;
  }

  async getDecryptedConfig(userId: number, key: string): Promise<string> {
    const setting = await this.settingRepository.findOne({
      where: { userId, key },
    });
    if (!setting) return '';
    return SENSITIVE_CONFIG_KEYS.has(key) ? this.decrypt(setting.value) : setting.value;
  }

  async setEncryptedConfig(userId: number, key: string, value: string): Promise<void> {
    if (!SENSITIVE_CONFIG_KEYS.has(key)) {
      throw new Error(`Setting ${key} is not registered as sensitive`);
    }
    await this.settingRepository.upsert({ userId, key, value: this.encrypt(value) }, [
      'userId',
      'key',
    ]);
  }

  async deleteConfig(userId: number, key: string): Promise<void> {
    await this.settingRepository.delete({ userId, key });
  }

  async updateConfig(userId: number, newConfig: UpdateConfigDto): Promise<{ success: boolean }> {
    const entries = Object.entries(newConfig).filter(([, value]) => value !== undefined);
    const reserved = entries.map(([key]) => key).filter((key) => !USER_CONFIG_KEYS.has(key));
    if (reserved.length > 0) {
      throw apiError(BadRequestException, 'SETTINGS_RESERVED', `Settings cannot be changed here: ${reserved.join(', ')}`);
    }
    if (newConfig.entryTemplates !== undefined) {
      assertValidEntryTemplates(newConfig.entryTemplates);
    }

    // Out of the public feed, new entries cannot be public, so their default stays private (ADR 0028)
    if (newConfig.defaultVisibility === 'public' && (await isOutOfPublicFeed(this.settingRepository, userId))) {
      entries.splice(entries.findIndex(([key]) => key === 'defaultVisibility'), 1, ['defaultVisibility', 'private']);
    }

    for (const [key, value] of entries) {
      await this.settingRepository.upsert(
        {
          userId,
          key,
          value: String(value),
        },
        ['userId', 'key'],
      );
    }

    return { success: true };
  }

  private encrypt(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv(ENCRYPTION_ALGORITHM, this.encryptionKey, iv);
    const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return `${iv.toString('hex')}:${cipher.getAuthTag().toString('hex')}:${encrypted.toString('hex')}`;
  }

  private decrypt(value: string): string {
    try {
      const [ivHex, authTagHex, encryptedHex] = value.split(':');
      if (!ivHex || !authTagHex || !encryptedHex) return '';
      const decipher = createDecipheriv(
        ENCRYPTION_ALGORITHM,
        this.encryptionKey,
        Buffer.from(ivHex, 'hex'),
      );
      decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
      return Buffer.concat([
        decipher.update(Buffer.from(encryptedHex, 'hex')),
        decipher.final(),
      ]).toString('utf8');
    } catch {
      return '';
    }
  }
}
