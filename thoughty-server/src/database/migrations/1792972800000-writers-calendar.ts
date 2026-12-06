import type { MigrationInterface, QueryRunner } from 'typeorm';

/** The tables of the reminders that follow the profile's time zone, with each a `time_zone` and an `updated_at`. */
const REMINDER_TABLES = ['life_check_in_reminders', 'writing_reminder_emails', 'on_this_day_emails', 'monthly_recap_emails', 'year_review_emails'];

/**
 * The writer's time zone and week start (ADR 0030):
 * - **`users.time_zone`** and **`users.week_start`**: what the writer chose in Profile; null while they follow the device;
 * - **`users.device_time_zone`** and **`users.device_week_start`**: what the writer's browser last reported, so the server
 *   knows the zone and week start for work done without a browser (reminders, the check-in's due periods, counters);
 * - week starts are `monday`, `saturday` or `sunday`.
 *
 * Nothing a reminder had is lost: each keeps its hour, channels and zone. The device zone starts as the zone the writer's
 * reminders were saved with (the browser's when saved): the check-in reminder's first, else the one changed last, so
 * every reminder keeps arriving at the same hour until the browser reports another zone.
 */
export class WritersCalendar1792972800000 implements MigrationInterface {
  name = 'WritersCalendar1792972800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // The check-in reminder first (rank 0), then whichever other reminder was changed last
    const saved = REMINDER_TABLES.map((table, index) => `SELECT user_id, time_zone, ${Math.min(index, 1)} AS rank, updated_at FROM ${table}`)
      .join('\n          UNION ALL ');
    await queryRunner.query(`
      ALTER TABLE users
        ADD COLUMN time_zone VARCHAR(64) NULL,
        ADD COLUMN week_start VARCHAR(8) NULL,
        ADD COLUMN device_time_zone VARCHAR(64) NULL,
        ADD COLUMN device_week_start VARCHAR(8) NULL,
        ADD CONSTRAINT chk_users_week_start CHECK (week_start IN ('monday', 'saturday', 'sunday')),
        ADD CONSTRAINT chk_users_device_week_start CHECK (device_week_start IN ('monday', 'saturday', 'sunday'));

      UPDATE users u SET device_time_zone = saved.time_zone
        FROM (
          SELECT DISTINCT ON (user_id) user_id, time_zone
            FROM (${saved}) reminders
           ORDER BY user_id, rank, updated_at DESC
        ) saved
       WHERE saved.user_id = u.id;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users
        DROP CONSTRAINT IF EXISTS chk_users_device_week_start,
        DROP CONSTRAINT IF EXISTS chk_users_week_start,
        DROP COLUMN IF EXISTS device_week_start,
        DROP COLUMN IF EXISTS device_time_zone,
        DROP COLUMN IF EXISTS week_start,
        DROP COLUMN IF EXISTS time_zone;
    `);
  }
}
