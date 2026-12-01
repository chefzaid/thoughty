import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from './user.entity';

/**
 * One device a writer turned "Writing reminder on this device" on for: the browser's Web Push subscription,
 * one row per device. The endpoint is the address on the browser vendor's push service the reminders are
 * posted to, and `p256dh` and `auth` are the keys that encrypt them for that browser alone (RFC 8291). Only
 * the browser and system names of the device are kept, never its user agent. It goes with the account, and
 * the push service answering 404 or 410 (the browser dropped it) deletes it.
 */
@Entity('push_subscriptions')
@Index('uq_push_subscriptions_endpoint', ['endpoint'], { unique: true })
@Index('idx_push_subscriptions_user', ['userId'])
export class PushSubscription {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ type: 'varchar', length: 2048 })
  endpoint: string;

  /** The browser's P-256 public key, base64url. */
  @Column({ type: 'varchar', length: 128 })
  p256dh: string;

  /** The browser's authentication secret, base64url. */
  @Column({ type: 'varchar', length: 64 })
  auth: string;

  /** The browser's name when the device was added, such as "Firefox"; null when unknown. */
  @Column({ type: 'varchar', length: 40, nullable: true })
  browser: string | null;

  /** The system's name when the device was added, such as "Android"; null when unknown. */
  @Column({ type: 'varchar', length: 40, nullable: true })
  system: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
