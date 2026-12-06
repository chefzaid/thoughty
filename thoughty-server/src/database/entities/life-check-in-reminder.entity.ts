import { Column, Entity } from 'typeorm';
import { OptInEmailSetting } from './opt-in-email-setting.base';

/**
 * A writer's Life tracking check-in reminder (ADR 0029 › Links and check-ins): every local day at the chosen hour, on a
 * day when a period of a metric the check-in asks for ends without a value, by email (`enabled`) and as a notification
 * to the writer's devices with reminders on (`push`). `diaryId` stays null: the check-in reads no diary.
 */
@Entity('life_check_in_reminders')
export class LifeCheckInReminder extends OptInEmailSetting {
  /** The reminder also goes to the writer's devices with reminders on. */
  @Column({ type: 'boolean', default: false })
  push: boolean;
}
