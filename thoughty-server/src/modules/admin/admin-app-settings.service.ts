import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import {
  ANNOUNCEMENT_SETTING,
  APP_LIMIT_KEYS,
  APP_LIMITS,
  APP_SETTINGS_CACHE_TTL_MS,
  appLimitSettingKey,
  AppSettingsService,
  effectiveLimit,
  isAnnouncementShowing,
  MAINTENANCE_SETTING,
  readAnnouncement,
  readMaintenance,
  type AppLimitKey,
  type StoredAnnouncement,
  type StoredMaintenance,
} from '@/common/app-settings';
import { apiError } from '@/common/errors';
import type { AdminSettingAction } from '@/database/entities';
import type { AdminLimitDto, AdminSettingsResponseDto, PublishAnnouncementDto, SetMaintenanceDto } from './dto';

interface SettingRow {
  key: string;
  value: string;
  updated_at: Date;
  updated_by: string | null;
}

/** What a change makes of a setting's stored value: a new value, null to remove it, or the same to change nothing. */
type NextValue = (current: string | undefined) => string | null;

const noteOf = (note: string | null | undefined): string | null => note?.trim() || null;

/**
 * Admin › App settings: the announcement, read-only maintenance and the limits, each stored in `app_settings`. A
 * change and its row in the admin log (with the setting's key, its value before and after, and the admin's optional
 * note) are written in one transaction, the setting's row locked first; a change to what is already stored writes
 * and logs nothing. This replica forgets its copy of the settings at once, the others within the cache's time to
 * live, which the page says.
 */
@Injectable()
export class AdminAppSettingsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly settings: AppSettingsService,
  ) {}

  /** Every setting, read from the database rather than the cache, so the admin sees what was just saved. */
  async get(): Promise<AdminSettingsResponseDto> {
    const rows = (await this.dataSource.query(
      `SELECT s.key, s.value, s.updated_at, u.username AS updated_by
         FROM app_settings s LEFT JOIN users u ON u.id = s.updated_by
        WHERE s.key IN ($1, $2) OR s.key = ANY($3)`,
      [ANNOUNCEMENT_SETTING, MAINTENANCE_SETTING, APP_LIMIT_KEYS.map(appLimitSettingKey)],
    )) as SettingRow[];
    const byKey = new Map(rows.map((row) => [row.key, row]));
    const announcementRow = byKey.get(ANNOUNCEMENT_SETTING);
    const announcement = readAnnouncement(announcementRow?.value);
    const maintenanceRow = byKey.get(MAINTENANCE_SETTING);
    const maintenance = readMaintenance(maintenanceRow?.value);
    return {
      announcement: announcement && {
        ...announcement,
        showing: isAnnouncementShowing(announcement, Date.now()),
        updatedBy: announcementRow?.updated_by ?? null,
      },
      maintenance: {
        readOnly: maintenance !== null,
        message: maintenance?.message ?? null,
        since: maintenance?.since ?? null,
        updatedBy: maintenance ? (maintenanceRow?.updated_by ?? null) : null,
      },
      limits: APP_LIMIT_KEYS.map((key) => toLimit(key, byKey.get(appLimitSettingKey(key)))),
      cacheSeconds: APP_SETTINGS_CACHE_TTL_MS / 1000,
    };
  }

  /**
   * Publishes an announcement in place of the one before, with a new id, so writers who dismissed that one see this
   * one. `400 VALIDATION_FAILED` without text in any language, or with an end that has already passed.
   */
  async publishAnnouncement(adminId: number, dto: PublishAnnouncementDto): Promise<AdminSettingsResponseDto> {
    const es = dto.es ?? '';
    if (!dto.en && !dto.fr && !es) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Write the announcement in English, French or Spanish, or in several');
    }
    const now = new Date();
    if (dto.endsAt && Date.parse(dto.endsAt) <= now.getTime()) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'endsAt must be in the future');
    }
    const announcement: StoredAnnouncement = {
      id: randomUUID(),
      en: dto.en,
      fr: dto.fr,
      es,
      severity: dto.severity ?? 'info',
      endsAt: dto.endsAt ? new Date(dto.endsAt).toISOString() : null,
      publishedAt: now.toISOString(),
    };
    await this.change(adminId, ANNOUNCEMENT_SETTING, 'banner_publish', dto.note, () => JSON.stringify(announcement));
    return this.get();
  }

  /** Takes the announcement down; `409 ADMIN_ANNOUNCEMENT_NONE` when none is published. */
  async unpublishAnnouncement(adminId: number, note?: string | null): Promise<AdminSettingsResponseDto> {
    await this.change(adminId, ANNOUNCEMENT_SETTING, 'banner_unpublish', note, (current) => {
      if (current === undefined) throw apiError(ConflictException, 'ADMIN_ANNOUNCEMENT_NONE');
      return null;
    });
    return this.get();
  }

  /**
   * Turns read-only maintenance on, or changes its message while on (keeping when it started), or turns it off;
   * `409 ADMIN_MAINTENANCE_UNCHANGED` when turning it off while it is off.
   */
  async setMaintenance(adminId: number, { readOnly, message, note }: SetMaintenanceDto): Promise<AdminSettingsResponseDto> {
    if (readOnly) {
      await this.change(adminId, MAINTENANCE_SETTING, 'maintenance_on', note, (current) => {
        const maintenance: StoredMaintenance = {
          message: message?.trim() || null,
          since: readMaintenance(current)?.since ?? new Date().toISOString(),
        };
        return JSON.stringify(maintenance);
      });
    } else {
      await this.change(adminId, MAINTENANCE_SETTING, 'maintenance_off', note, (current) => {
        if (current === undefined) throw apiError(ConflictException, 'ADMIN_MAINTENANCE_UNCHANGED');
        return null;
      });
    }
    return this.get();
  }

  /** Sets a limit within its bounds; `400 ADMIN_LIMIT_OUT_OF_RANGE` outside them. */
  async setLimit(adminId: number, key: AppLimitKey, value: number, note?: string | null): Promise<AdminSettingsResponseDto> {
    const { min, max } = APP_LIMITS[key];
    if (!Number.isInteger(value) || value < min || value > max) {
      throw apiError(BadRequestException, 'ADMIN_LIMIT_OUT_OF_RANGE', `${key} must be a whole number from ${min} to ${max}`);
    }
    await this.change(adminId, appLimitSettingKey(key), 'limit_set', note, () => String(value));
    return this.get();
  }

  /** Puts a limit back to its default; `409 ADMIN_LIMIT_NOT_OVERRIDDEN` when it is there already. */
  async resetLimit(adminId: number, key: AppLimitKey, note?: string | null): Promise<AdminSettingsResponseDto> {
    await this.change(adminId, appLimitSettingKey(key), 'limit_reset', note, (current) => {
      if (current === undefined) throw apiError(ConflictException, 'ADMIN_LIMIT_NOT_OVERRIDDEN');
      return null;
    });
    return this.get();
  }

  /** Writes the setting's next value (or removes it) and logs the change, unless it changes nothing. */
  private async change(
    adminId: number,
    key: string,
    action: AdminSettingAction,
    note: string | null | undefined,
    next: NextValue,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const [row] = (await manager.query(`SELECT value FROM app_settings WHERE key = $1 FOR UPDATE`, [key])) as {
        value: string;
      }[];
      const value = next(row?.value);
      if (value === (row?.value ?? null)) return;
      if (value === null) {
        await manager.query(`DELETE FROM app_settings WHERE key = $1`, [key]);
      } else {
        await manager.query(
          `INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
           ON CONFLICT (key) DO UPDATE
             SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at`,
          [key, value, adminId],
        );
      }
      await manager.query(
        `INSERT INTO admin_actions (admin_id, action, setting, previous_value, value, note) VALUES ($1, $2, $3, $4, $5, $6)`,
        [adminId, action, key, row?.value ?? null, value, noteOf(note)],
      );
    });
    this.settings.invalidate();
  }
}

function toLimit(key: AppLimitKey, row: SettingRow | undefined): AdminLimitDto {
  const { default: fallback, min, max, unit } = APP_LIMITS[key];
  return {
    key,
    unit,
    value: effectiveLimit(key, row?.value),
    default: fallback,
    min,
    max,
    overridden: row !== undefined,
    updatedAt: row ? new Date(row.updated_at).toISOString() : null,
    updatedBy: row?.updated_by ?? null,
  };
}
