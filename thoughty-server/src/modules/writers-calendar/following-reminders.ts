import type { EntityManager } from 'typeorm';
import { CHECK_IN_REMINDER_SCHEDULE } from '@/modules/life-check-in-reminder/life-check-in-reminder-schedule';
import { nextWeeklyDelivery } from '@/modules/memoir/memoir-schedule';
import { MONTHLY_RECAP_SCHEDULE } from '@/modules/monthly-recap-email/monthly-recap-schedule';
import { ON_THIS_DAY_SCHEDULE } from '@/modules/on-this-day-email/on-this-day-schedule';
import type { OptInEmailSchedule } from '@/modules/opt-in-email/opt-in-email-schedule';
import { WRITING_REMINDER_SCHEDULE } from '@/modules/writing-reminder-email/writing-reminder-schedule';
import { YEAR_REVIEW_EMAIL_SCHEDULE } from '@/modules/year-review-email/year-review-email-schedule';

/** A reminder table that keeps the profile's zone in `time_zone`, each row due at its local `delivery_hour`. */
interface HourlyReminderTable {
  table: string;
  /** The column that names a row. */
  key: 'user_id' | 'diary_id';
  schedule: OptInEmailSchedule;
}

/** Every reminder that follows the writer's time zone and arrives at a local hour (ADR 0030 › Reminders). */
export const FOLLOWING_REMINDERS: readonly HourlyReminderTable[] = [
  { table: 'life_check_in_reminders', key: 'user_id', schedule: CHECK_IN_REMINDER_SCHEDULE },
  { table: 'writing_reminder_emails', key: 'user_id', schedule: WRITING_REMINDER_SCHEDULE },
  { table: 'diary_writing_reminders', key: 'diary_id', schedule: WRITING_REMINDER_SCHEDULE },
  { table: 'on_this_day_emails', key: 'user_id', schedule: ON_THIS_DAY_SCHEDULE },
  { table: 'monthly_recap_emails', key: 'user_id', schedule: MONTHLY_RECAP_SCHEDULE },
  { table: 'year_review_emails', key: 'user_id', schedule: YEAR_REVIEW_EMAIL_SCHEDULE },
];

/**
 * Moves every reminder of the writer to `timeZone`, each at its own local hour (the memoir's question on its own weekday),
 * next due the next time that hour comes round there; and the cloud backups name their files by that zone's day. A
 * reminder already in the zone is left as it is. Runs in the transaction that changes the writer's zone.
 */
export async function moveRemindersTo(manager: EntityManager, userId: number, timeZone: string, now = new Date()): Promise<void> {
  for (const { table, key, schedule } of FOLLOWING_REMINDERS) {
    const rows = (await manager.query(
      `SELECT ${key} AS key, delivery_hour AS hour FROM ${table} WHERE user_id = $1 AND time_zone <> $2`,
      [userId, timeZone],
    )) as { key: number; hour: number }[];
    for (const row of rows) {
      await manager.query(
        `UPDATE ${table} SET time_zone = $2, next_send_at = $3, updated_at = CURRENT_TIMESTAMP WHERE ${key} = $1`,
        [row.key, timeZone, schedule.next(now, row.hour, timeZone)],
      );
    }
  }
  const programs = (await manager.query(
    'SELECT id, delivery_weekday AS weekday FROM memoir_programs WHERE user_id = $1 AND time_zone <> $2',
    [userId, timeZone],
  )) as { id: number; weekday: number }[];
  for (const program of programs) {
    await manager.query(
      'UPDATE memoir_programs SET time_zone = $2, next_delivery_at = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [program.id, timeZone, nextWeeklyDelivery(now, program.weekday, timeZone)],
    );
  }
  await manager.query(
    String.raw`UPDATE settings SET value = $2 WHERE user_id = $1 AND key LIKE 'cloud\_%\_sync\_time\_zone' AND value <> $2`,
    [userId, timeZone],
  );
}
