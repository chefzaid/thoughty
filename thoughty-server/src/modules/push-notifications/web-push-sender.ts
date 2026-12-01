import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** The server's VAPID identity (RFC 8292): the key pair push services check each request against, and a contact. */
export interface VapidDetails {
  /** base64url, the `applicationServerKey` browsers subscribe with. */
  publicKey: string;
  privateKey: string;
  /** An `https:` or `mailto:` address push services can reach the operator at. */
  subject: string;
}

/** A device to send to: its push service endpoint and the keys that encrypt for it. */
export interface PushTarget {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface PushSendOptions {
  /** Seconds the push service keeps the message for a device that is offline. */
  ttl: number;
  /** A newer message with the same topic replaces one still waiting on the push service. */
  topic: string;
}

/** The VAPID settings from the environment, or null unless all three are set. */
export function readVapidDetails(config: Pick<ConfigService, 'get'>): VapidDetails | null {
  const read = (name: string) => config.get<string>(name)?.trim() ?? '';
  const details = {
    publicKey: read('WEB_PUSH_VAPID_PUBLIC_KEY'),
    privateKey: read('WEB_PUSH_VAPID_PRIVATE_KEY'),
    subject: read('WEB_PUSH_SUBJECT'),
  };
  return details.publicKey && details.privateKey && details.subject ? details : null;
}

/** The HTTP status a push service answered a failed send with, or null when it was never reached. */
export function pushFailureStatus(error: unknown): number | null {
  const status = (error as { statusCode?: unknown } | null)?.statusCode;
  return typeof status === 'number' ? status : null;
}

/**
 * Posts one message to one device through the `web-push` library: the payload is encrypted for that browser
 * (aes128gcm, RFC 8291) and the request signed with the server's VAPID key, so the push service carries a
 * message it cannot read. The library is an ES module, loaded the first time something is sent, so a server
 * without VAPID keys never loads it.
 */
@Injectable()
export class WebPushSender {
  readonly vapid: VapidDetails | null;

  constructor(config: ConfigService) {
    this.vapid = readVapidDetails(config);
  }

  /** Resolves once the push service accepted the message; rejects with its status (`pushFailureStatus`) otherwise. */
  async send(target: PushTarget, payload: string, options: PushSendOptions): Promise<void> {
    if (!this.vapid) {
      throw new Error('Web push is not configured');
    }
    const { sendNotification } = await import('web-push');
    await sendNotification(target, payload, {
      vapidDetails: this.vapid,
      TTL: options.ttl,
      topic: options.topic,
      urgency: 'normal',
      contentEncoding: 'aes128gcm',
      timeout: 10_000,
    });
  }
}
