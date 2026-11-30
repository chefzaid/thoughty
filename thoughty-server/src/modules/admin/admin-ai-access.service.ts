import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { apiError } from '@/common/errors';
import { notifyRealtime } from '@/common/realtime/realtime-events';
import { AI_ACCESS_DISABLED_SETTING } from '@/modules/config/config.service';
import {
  AI_DISABLED_WRITERS_LIMIT,
  type AiAccessChangeDto,
  type AiDisabledWritersResponseDto,
  type AiWriterDto,
  type SetAiAccessDto,
} from './dto';

/**
 * The writers an admin turned AI off for (accounts being deleted left out), the most recent first, each with the
 * note of the latest `ai_disable` and who wrote it.
 */
const DISABLED_WRITERS_SQL = `
  SELECT u.id, u.username, s.value AS ai_disabled_at, d.note, au.username AS disabled_by
    FROM settings s
    JOIN users u ON u.id = s.user_id AND u.deleted_at IS NULL
    LEFT JOIN LATERAL (
      SELECT a.note, a.admin_id
        FROM admin_actions a
       WHERE a.writer_id = u.id AND a.action = 'ai_disable'
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT 1
    ) d ON true
    LEFT JOIN users au ON au.id = d.admin_id
   WHERE s.key = $1
   ORDER BY s.value DESC, u.id
   LIMIT $2
`;

interface WriterRow {
  id: number;
  username: string;
  ai_disabled_at: string | null;
}

const toWriter = (row: WriterRow): AiWriterDto => ({
  id: Number(row.id),
  username: row.username,
  aiDisabledAt: row.ai_disabled_at,
});

/**
 * Admin › AI access: turning AI off for one writer, and back on, always with a note. The state is the writer's
 * `aiAccessDisabledAt` setting, which `resolveOpenRouterCredential` reads on every AI call (so it applies at once,
 * on every replica); the change, its row in the admin log and the writer's notice (`aiAccess` in their bell, read
 * from that row: never the note nor the admin) are written in one transaction.
 */
@Injectable()
export class AdminAiAccessService {
  constructor(private readonly dataSource: DataSource) {}

  async listDisabled(): Promise<AiDisabledWritersResponseDto> {
    const rows = (await this.dataSource.query(DISABLED_WRITERS_SQL, [
      AI_ACCESS_DISABLED_SETTING,
      AI_DISABLED_WRITERS_LIMIT,
    ])) as (WriterRow & { note: string | null; disabled_by: string | null })[];
    return {
      writers: rows.map((row) => ({ ...toWriter(row), note: row.note, disabledBy: row.disabled_by })),
    };
  }

  /** The writer with this id, or else this username in any case; `404 ADMIN_WRITER_NOT_FOUND` for none. */
  async lookup(writer: string): Promise<AiWriterDto> {
    const id = /^\d{1,9}$/.test(writer) ? Number(writer) : null;
    const [row] = (await this.dataSource.query(
      `SELECT u.id, u.username, s.value AS ai_disabled_at
         FROM users u LEFT JOIN settings s ON s.user_id = u.id AND s.key = $3
        WHERE u.deleted_at IS NULL AND (u.id = $1 OR lower(u.username) = lower($2))
        ORDER BY u.id = $1 DESC
        LIMIT 1`,
      [id, writer, AI_ACCESS_DISABLED_SETTING],
    )) as WriterRow[];
    if (!row) {
      throw apiError(NotFoundException, 'ADMIN_WRITER_NOT_FOUND');
    }
    return toWriter(row);
  }

  /**
   * Turns AI off (`enabled: false`) or back on for the writer. Their row is locked first, so two admins at once log
   * one change; `404 ADMIN_WRITER_NOT_FOUND` for no such account (or one being deleted), `409
   * ADMIN_AI_ACCESS_UNCHANGED` when AI is already so for them.
   */
  async set(adminId: number, writerId: number, { enabled, note }: SetAiAccessDto): Promise<AiAccessChangeDto> {
    return this.dataSource.transaction(async (manager) => {
      const [writer] = (await manager.query(
        `SELECT u.username, s.value IS NOT NULL AS disabled, CURRENT_TIMESTAMP AS now
           FROM users u LEFT JOIN settings s ON s.user_id = u.id AND s.key = $2
          WHERE u.id = $1 AND u.deleted_at IS NULL
            FOR UPDATE OF u`,
        [writerId, AI_ACCESS_DISABLED_SETTING],
      )) as { username: string; disabled: boolean; now: Date }[];
      if (!writer) {
        throw apiError(NotFoundException, 'ADMIN_WRITER_NOT_FOUND');
      }
      if (writer.disabled !== enabled) {
        throw apiError(ConflictException, 'ADMIN_AI_ACCESS_UNCHANGED');
      }
      const changedAt = new Date(writer.now).toISOString();
      if (enabled) {
        await manager.query(`DELETE FROM settings WHERE user_id = $1 AND key = $2`, [writerId, AI_ACCESS_DISABLED_SETTING]);
      } else {
        await manager.query(`INSERT INTO settings (user_id, key, value) VALUES ($1, $2, $3)`, [
          writerId,
          AI_ACCESS_DISABLED_SETTING,
          changedAt,
        ]);
      }
      await manager.query(
        `INSERT INTO admin_actions (admin_id, action, writer_id, note, created_at) VALUES ($1, $2, $3, $4, $5)`,
        [adminId, enabled ? 'ai_enable' : 'ai_disable', writerId, note, writer.now],
      );
      await notifyRealtime(manager, [{ type: 'activity', userId: writerId }]);
      return { writerId, username: writer.username, enabled, changedAt };
    });
  }
}
