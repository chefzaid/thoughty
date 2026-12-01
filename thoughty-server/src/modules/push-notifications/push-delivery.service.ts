import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PushSubscription } from '@/database/entities';
import { pushFailureStatus, type PushSendOptions, WebPushSender } from './web-push-sender';

/** What a notification shows; the service worker (`thoughty-web/src/serviceWorker/pushNotifications.ts`) reads it. */
export interface PushNotificationPayload {
  title: string;
  body: string;
  /** The app path a click opens, on the app's own origin (`/journal?diary=3`). */
  url: string;
  /** A newer notification with the same tag replaces the one still shown. */
  tag: string;
}

/** The push service's answers that mean the subscription is gone for good (RFC 8030): the device is removed. */
const GONE_STATUSES = new Set([404, 410]);

/**
 * Sends a notification to each of a writer's devices. Each message is encrypted for its browser by the push
 * protocol, so the browser vendor's push service carries it without reading it. A device whose push service
 * answers 404 or 410 is deleted; any other failure is logged with the writer's ID and the status only, never
 * the endpoint.
 */
@Injectable()
export class PushDeliveryService {
  private readonly logger = new Logger(PushDeliveryService.name);

  constructor(
    @InjectRepository(PushSubscription)
    private readonly subscriptionRepository: Repository<PushSubscription>,
    private readonly sender: WebPushSender,
  ) {}

  /** Whether this server can send to devices at all (its VAPID keys are set). */
  isConfigured(): boolean {
    return this.sender.vapid !== null;
  }

  /** Answers how many of the writer's devices the push services accepted the notification for. */
  async sendToUser(userId: number, notification: PushNotificationPayload, options: PushSendOptions): Promise<number> {
    if (!this.isConfigured()) return 0;
    const devices = await this.subscriptionRepository.find({ where: { userId }, order: { id: 'ASC' } });
    const payload = JSON.stringify(notification);
    const results = await Promise.all(devices.map((device) => this.sendToDevice(device, payload, options)));
    return results.filter(Boolean).length;
  }

  private async sendToDevice(device: PushSubscription, payload: string, options: PushSendOptions): Promise<boolean> {
    try {
      await this.sender.send({ endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } }, payload, options);
      return true;
    } catch (error) {
      const status = pushFailureStatus(error);
      if (status !== null && GONE_STATUSES.has(status)) {
        await this.subscriptionRepository.delete({ id: device.id });
        this.logger.log(`Removed a device of user ${device.userId} that its push service no longer knows (${status})`);
      } else {
        this.logger.warn(`Push to a device of user ${device.userId} failed: ${status ?? (error instanceof Error ? error.name : 'unknown error')}`);
      }
      return false;
    }
  }
}
