import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { sharingRestricted } from '@/common/entry-audience';
import { apiError } from '@/common/errors';
import type { ReportReason } from '@/database/entities';
import type {
  LiftedRestriction,
  LiftRestrictionDto,
  LiftRestrictionResponseDto,
  RestrictedWriterDto,
  RestrictedWritersResponseDto,
} from './dto';

/** How many restricted writers the admin's list holds at once. */
export const RESTRICTED_WRITERS_LIMIT = 100;

/**
 * The writers suspended or banned from sharing now (accounts being deleted left out), each with the decision behind
 * it: their latest ban while banned, else their latest suspension, with its entry. The most recently restricted
 * first; a restriction with no logged decision last.
 */
const RESTRICTED_WRITERS_SQL = `
  SELECT u.id, u.username, u.sharing_suspended_until, u.sharing_banned_at,
         d.action, d.entry_id, d.reason, d.created_at AS decided_at,
         to_char(e.date, 'YYYY-MM-DD') AS entry_date, e.title AS entry_title
    FROM users u
    LEFT JOIN LATERAL (
      SELECT a.action, a.entry_id, a.reason, a.created_at
        FROM moderation_actions a
       WHERE a.writer_id = u.id AND a.action = CASE WHEN u.sharing_banned_at IS NULL THEN 'suspend' ELSE 'ban' END
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT 1
    ) d ON true
    LEFT JOIN entries e ON e.id = d.entry_id
   WHERE u.deleted_at IS NULL AND ${sharingRestricted('u')}
   ORDER BY d.created_at DESC NULLS LAST, u.id
   LIMIT $1
`;

interface RestrictedWriterRow {
  id: number;
  username: string;
  sharing_suspended_until: Date | null;
  sharing_banned_at: Date | null;
  action: 'suspend' | 'ban' | null;
  entry_id: number | null;
  reason: ReportReason | null;
  decided_at: Date | null;
  entry_date: string | null;
  entry_title: string | null;
}

const toIso = (value: Date | null): string | null => (value === null ? null : new Date(value).toISOString());

function toRestrictedWriter(row: RestrictedWriterRow): RestrictedWriterDto {
  return {
    id: Number(row.id),
    username: row.username,
    // An ended suspension beside a ban is no longer a restriction of its own
    sharingSuspendedUntil:
      row.sharing_suspended_until && new Date(row.sharing_suspended_until).getTime() > Date.now()
        ? toIso(row.sharing_suspended_until)
        : null,
    sharingBannedAt: toIso(row.sharing_banned_at),
    restrictionCase:
      row.action === null || row.decided_at === null
        ? null
        : {
            action: row.action,
            entryId: row.entry_id === null ? null : Number(row.entry_id),
            entryDate: row.entry_date,
            entryTitle: row.entry_title,
            reason: row.reason,
            decidedAt: new Date(row.decided_at).toISOString(),
          },
  };
}

/**
 * The writers moderation keeps from sharing, and an admin lifting that: the suspension and the ban are cleared and a
 * `lift` row with the admin's note goes to the audit log in one transaction, which also tells the writer in the bell.
 * Entries hidden or removed by moderation stay so; only the writer's sharing comes back.
 */
@Injectable()
export class RestrictedWritersService {
  constructor(private readonly dataSource: DataSource) {}

  async list(): Promise<RestrictedWritersResponseDto> {
    const rows = (await this.dataSource.query(RESTRICTED_WRITERS_SQL, [RESTRICTED_WRITERS_LIMIT])) as RestrictedWriterRow[];
    return { writers: rows.map(toRestrictedWriter) };
  }

  /**
   * Lifts what keeps the writer from sharing. The writer's row is locked first, so two admins lifting at once log one
   * lift; `404 MODERATION_WRITER_NOT_FOUND` for no such account (or one being deleted), `409
   * MODERATION_NOTHING_TO_LIFT` for a writer who may share already (never restricted, lifted, or whose suspension ran
   * out).
   */
  async lift(adminId: number, writerId: number, { note }: LiftRestrictionDto): Promise<LiftRestrictionResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const [writer] = (await manager.query(
        `SELECT COALESCE(sharing_suspended_until > CURRENT_TIMESTAMP, false) AS suspended,
                sharing_banned_at IS NOT NULL AS banned, CURRENT_TIMESTAMP AS now
           FROM users
          WHERE id = $1 AND deleted_at IS NULL
            FOR UPDATE`,
        [writerId],
      )) as { suspended: boolean; banned: boolean; now: Date }[];
      if (!writer) {
        throw apiError(NotFoundException, 'MODERATION_WRITER_NOT_FOUND');
      }
      const lifted: LiftedRestriction[] = [
        ...(writer.suspended ? (['suspension'] as const) : []),
        ...(writer.banned ? (['ban'] as const) : []),
      ];
      if (lifted.length === 0) {
        throw apiError(ConflictException, 'MODERATION_NOTHING_TO_LIFT');
      }
      await manager.query(`UPDATE users SET sharing_suspended_until = NULL, sharing_banned_at = NULL WHERE id = $1`, [
        writerId,
      ]);
      await manager.query(
        `INSERT INTO moderation_actions (admin_id, writer_id, entry_id, action, note, created_at)
         VALUES ($1, $2, NULL, 'lift', $3, $4)`,
        [adminId, writerId, note, writer.now],
      );
      return { writerId, lifted, liftedAt: new Date(writer.now).toISOString() };
    });
  }
}
