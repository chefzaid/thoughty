import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';
import { canonicalTimeZone } from '@/common/utils/time-zone.util';
import { moveLifeWeeks } from '@/modules/life/life-weeks';
import type { ReportDeviceCalendarDto, UpdateWritersCalendarDto, WritersCalendarDto } from './dto';
import { moveRemindersTo } from './following-reminders';
import { effectiveCalendar, isWeekStart, type StoredCalendar, type WritersCalendar } from './writers-calendar';

const STORED_SQL = `SELECT time_zone AS "timeZone", week_start AS "weekStart", device_time_zone AS "deviceTimeZone",
                           device_week_start AS "deviceWeekStart"
                      FROM users WHERE id = $1`;

/**
 * The writer's time zone and week start (ADR 0030). The writer's choice, else what their browser last reported, else
 * Europe/Paris and Monday. When the zone or week start in use changes, the writer's reminders move to the new zone and
 * their weekly Life tracking values to the new weeks, in the same transaction.
 */
@Injectable()
export class WritersCalendarService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async get(userId: number): Promise<WritersCalendarDto> {
    return toDto(await this.stored(this.dataSource.manager, userId));
  }

  /** The zone and week start in use for the writer. */
  async effective(userId: number, manager: EntityManager = this.dataSource.manager): Promise<WritersCalendar> {
    return effectiveCalendar(await this.stored(manager, userId));
  }

  /** Saves the writer's own choice (null follows the device). */
  update(userId: number, dto: UpdateWritersCalendarDto): Promise<WritersCalendarDto> {
    return this.change(userId, {
      timeZone: dto.timeZone === null ? null : canonicalTimeZone(dto.timeZone),
      weekStart: dto.weekStart,
    });
  }

  /** Keeps what the writer's browser reads, used while the writer has not chosen. */
  reportDevice(userId: number, dto: ReportDeviceCalendarDto): Promise<WritersCalendarDto> {
    return this.change(userId, { deviceTimeZone: canonicalTimeZone(dto.timeZone), deviceWeekStart: dto.weekStart });
  }

  private change(userId: number, changes: Partial<StoredCalendar>): Promise<WritersCalendarDto> {
    return this.dataSource.transaction(async (manager) => {
      // Locks the writer's row, so two changes at once move weeks and reminders one after the other
      const before = await this.stored(manager, userId, ' FOR UPDATE');
      const after = { ...before, ...changes };
      await manager.query(
        'UPDATE users SET time_zone = $2, week_start = $3, device_time_zone = $4, device_week_start = $5 WHERE id = $1',
        [userId, after.timeZone, after.weekStart, after.deviceTimeZone, after.deviceWeekStart],
      );
      const [was, is] = [effectiveCalendar(before), effectiveCalendar(after)];
      if (was.weekStart !== is.weekStart) await moveLifeWeeks(manager, userId, is.weekStart);
      // Reminders saved before the profile had a zone may still hold another one, so every change brings them in line
      await moveRemindersTo(manager, userId, is.timeZone);
      return toDto(after);
    });
  }

  private async stored(manager: EntityManager, userId: number, lock = ''): Promise<StoredCalendar> {
    const [row] = (await manager.query(`${STORED_SQL}${lock}`, [userId])) as StoredCalendar[];
    return row ?? { timeZone: null, weekStart: null, deviceTimeZone: null, deviceWeekStart: null };
  }
}

function toDto(stored: StoredCalendar): WritersCalendarDto {
  const effective = effectiveCalendar(stored);
  return {
    timeZone: stored.timeZone,
    weekStart: isWeekStart(stored.weekStart) ? stored.weekStart : null,
    deviceTimeZone: stored.deviceTimeZone,
    deviceWeekStart: isWeekStart(stored.deviceWeekStart) ? stored.deviceWeekStart : null,
    effectiveTimeZone: effective.timeZone,
    effectiveWeekStart: effective.weekStart,
  };
}
