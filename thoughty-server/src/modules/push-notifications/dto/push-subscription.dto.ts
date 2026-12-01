import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDefined, IsString, IsUrl, Matches, MaxLength, ValidateNested } from 'class-validator';

/** Base64url without padding, as browsers write a subscription's keys. */
const BASE64URL = /^[A-Za-z0-9_-]+$/;

/** The keys a browser's push subscription encrypts with (`PushSubscription.toJSON().keys`). */
export class PushSubscriptionKeysDto {
  @ApiProperty({ description: 'The browser’s P-256 public key, base64url (65 bytes)', example: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', maxLength: 128 })
  @IsString()
  @MaxLength(128)
  @Matches(BASE64URL)
  p256dh!: string;

  @ApiProperty({ description: 'The browser’s authentication secret, base64url (16 bytes)', example: 'tBHItJI5svbpez7KI4CCXg', maxLength: 64 })
  @IsString()
  @MaxLength(64)
  @Matches(BASE64URL)
  auth!: string;
}

/** This device's push subscription, as the browser gives it (`PushSubscription.toJSON()`, without its expiry). */
export class PushSubscriptionDto {
  @ApiProperty({
    description: 'The address on the browser vendor’s push service (https only; the known services only)',
    example: 'https://fcm.googleapis.com/fcm/send/c1KrmpTuRm0:APA91bG',
    maxLength: 2048,
  })
  @IsString()
  @MaxLength(2048)
  @IsUrl({ protocols: ['https'], require_protocol: true, require_tld: true })
  endpoint!: string;

  @ApiProperty({ type: PushSubscriptionKeysDto })
  @IsDefined()
  @ValidateNested()
  @Type(() => PushSubscriptionKeysDto)
  keys!: PushSubscriptionKeysDto;
}

/** One device with the writing reminder on, by its browser and system, never its address or keys. */
export class PushDeviceDto {
  @ApiProperty({ example: 4 })
  id!: number;

  @ApiProperty({ type: String, nullable: true, example: 'Firefox', description: 'The browser’s name, null when unknown' })
  browser!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Android', description: 'The system’s name, null when unknown' })
  system!: string | null;

  @ApiProperty({ example: '2026-12-01T18:04:00.000Z', description: 'When the reminder was turned on there' })
  createdAt!: string;

  @ApiProperty({
    example: '3f7c0a0b9a3c4f1e8f0f6d2e1b5a9c7d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b',
    description: 'SHA-256 (hex) of the device’s endpoint, so the browser that holds it can tell itself in the list',
  })
  endpointHash!: string;
}

/** Whether this server sends reminders to devices, the key a browser subscribes with, and the writer's devices. */
export class PushDevicesDto {
  @ApiProperty({ description: 'False when the server has no VAPID keys: devices can then only be removed' })
  available!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The server’s VAPID public key (base64url), the applicationServerKey a browser subscribes with; null when unavailable',
    example: 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U',
  })
  publicKey!: string | null;

  @ApiProperty({ type: [PushDeviceDto], description: 'Oldest first' })
  devices!: PushDeviceDto[];
}
