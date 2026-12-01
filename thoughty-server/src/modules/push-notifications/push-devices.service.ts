import { BadRequestException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppSettingsService } from '@/common/app-settings';
import { apiError } from '@/common/errors';
import { PushSubscription } from '@/database/entities';
import { currentClientSoftware } from '@/modules/auth/account-activity/client-software';
import type { PushDevicesDto, PushSubscriptionDto } from './dto';
import { hashEndpoint, isKnownPushService } from './push-endpoint';
import { WebPushSender } from './web-push-sender';

/**
 * The devices a writer turned "Writing reminder on this device" on for, one push subscription each. A browser
 * has one endpoint: turning it on again there refreshes its keys, and turning it on there for another account
 * moves it to that account.
 */
@Injectable()
export class PushDevicesService {
  constructor(
    @InjectRepository(PushSubscription)
    private readonly subscriptionRepository: Repository<PushSubscription>,
    private readonly sender: WebPushSender,
    private readonly appSettings: AppSettingsService,
  ) {}

  /** Whether reminders can go to devices, the key browsers subscribe with, and the writer's devices, oldest first. */
  async list(userId: number): Promise<PushDevicesDto> {
    const devices = await this.subscriptionRepository.find({ where: { userId }, order: { createdAt: 'ASC', id: 'ASC' } });
    return {
      available: this.sender.vapid !== null,
      publicKey: this.sender.vapid?.publicKey ?? null,
      devices: devices.map((device) => ({
        id: device.id,
        browser: device.browser,
        system: device.system,
        createdAt: device.createdAt.toISOString(),
        endpointHash: hashEndpoint(device.endpoint),
      })),
    };
  }

  /** Whether the writer has at least one device to remind. */
  hasDevices(userId: number): Promise<boolean> {
    return this.subscriptionRepository.exists({ where: { userId } });
  }

  /**
   * Keeps this device's subscription for the writer, with the browser and system names of the request (never
   * its user agent). Only a known push service's endpoint is taken, and at most as many devices as the `pushDevices`
   * limit in effect (Admin › Limits, 10 by default); a lower limit keeps the devices already there.
   */
  async add(userId: number, dto: PushSubscriptionDto): Promise<PushDevicesDto> {
    if (!this.sender.vapid) {
      throw apiError(ServiceUnavailableException, 'PUSH_NOT_CONFIGURED');
    }
    if (!isKnownPushService(dto.endpoint)) {
      throw apiError(BadRequestException, 'PUSH_SERVICE_UNSUPPORTED');
    }
    const existing = await this.subscriptionRepository.findOne({ where: { endpoint: dto.endpoint }, select: { id: true, userId: true } });
    if (existing?.userId !== userId) {
      const limit = await this.appSettings.limit('pushDevices');
      if ((await this.subscriptionRepository.count({ where: { userId } })) >= limit) {
        throw apiError(BadRequestException, 'PUSH_DEVICE_LIMIT_REACHED', `Reminders are on for ${limit} devices already; remove one first`);
      }
    }

    const { browser, system } = currentClientSoftware();
    // Turned on again by the same writer, the device keeps the day it was added; by another, it starts afresh
    await this.subscriptionRepository.query(
      `
        INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, browser, system)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (endpoint) DO UPDATE
          SET created_at = CASE WHEN push_subscriptions.user_id = EXCLUDED.user_id
                                THEN push_subscriptions.created_at ELSE EXCLUDED.created_at END,
              user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth,
              browser = EXCLUDED.browser, system = EXCLUDED.system
      `,
      [userId, dto.endpoint, dto.keys.p256dh, dto.keys.auth, browser, system],
    );
    return this.list(userId);
  }

  /** Removes one of the writer's devices; reminders stop going there. */
  async remove(userId: number, id: number): Promise<PushDevicesDto> {
    const { affected } = await this.subscriptionRepository.delete({ id, userId });
    if (!affected) {
      throw apiError(NotFoundException, 'PUSH_DEVICE_NOT_FOUND');
    }
    return this.list(userId);
  }
}
