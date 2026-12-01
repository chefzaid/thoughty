import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { AppSettingsService, isAnnouncementShowing, type StoredAnnouncement } from '@/common/app-settings';
import { apiError } from '@/common/errors';
import { Setting } from '@/database/entities';
import { ANNOUNCEMENT_DISMISSED_SETTING } from '@/modules/config/config.service';
import type { AnnouncementDismissedDto, AppStatusDto } from './dto';

/**
 * What a signed-in writer's app needs of the deployment's app-wide settings: the announcement (and whether they
 * dismissed it), read-only maintenance, and the limits in effect. Read through the app settings cache.
 */
@Injectable()
export class AppStatusService {
  constructor(
    private readonly settings: AppSettingsService,
    @InjectRepository(Setting)
    private readonly userSettings: Repository<Setting>,
  ) {}

  async status(userId: number): Promise<AppStatusDto> {
    const [announcement, maintenance, limits] = await Promise.all([
      this.showingAnnouncement(),
      this.settings.maintenance(),
      this.settings.limits(),
    ]);
    const dismissed = announcement ? await this.dismissedId(userId) : null;
    return {
      announcement: announcement && { ...announcement, dismissed: dismissed === announcement.id },
      maintenance: { readOnly: maintenance !== null, message: maintenance?.message ?? null, since: maintenance?.since ?? null },
      limits,
    };
  }

  /**
   * Remembers that the writer dismissed the announcement shown; `404 ANNOUNCEMENT_NOT_FOUND` when it is no longer the
   * one published (or its end has passed).
   */
  async dismiss(userId: number, id: string): Promise<AnnouncementDismissedDto> {
    const announcement = await this.showingAnnouncement();
    if (announcement?.id !== id) {
      throw apiError(NotFoundException, 'ANNOUNCEMENT_NOT_FOUND');
    }
    await this.userSettings.upsert({ userId, key: ANNOUNCEMENT_DISMISSED_SETTING, value: id }, ['userId', 'key']);
    return { id, dismissed: true };
  }

  private async showingAnnouncement(): Promise<StoredAnnouncement | null> {
    const announcement = await this.settings.announcement();
    return announcement && isAnnouncementShowing(announcement, Date.now()) ? announcement : null;
  }

  private async dismissedId(userId: number): Promise<string | null> {
    const row = await this.userSettings.findOne({ where: { userId, key: ANNOUNCEMENT_DISMISSED_SETTING } });
    return row?.value ?? null;
  }
}
