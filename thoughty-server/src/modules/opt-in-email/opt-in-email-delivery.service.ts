import { Logger } from '@nestjs/common';
import type { ConfigService as NestConfigService } from '@nestjs/config';
import type { DataSource } from 'typeorm';
import { isValidTimeZone, localDateIn } from '@/common/utils/time-zone.util';
import { canReceiveEmail } from '@/common/utils/placeholder-email.util';
import { getUnsubscribeSecret } from '@/modules/auth/auth-secrets';
import {
  describeEmailFailure,
  type EmailService,
  type RenderedEmail,
} from '@/modules/auth/services/email.service';
import type { ConfigService } from '@/modules/config';
import { createEmailUnsubscribeToken } from './email-unsubscribe-token';
import type { OptInEmailKind } from './opt-in-email-kind';
import { type EmailLanguage, resolveEmailLanguage } from './opt-in-email-layout';
import type { OptInEmailSchedule } from './opt-in-email-schedule';

const DELIVERY_BATCH_SIZE = 50;

interface DueRow {
  user_id: number;
  /** The email itself is on; a row can also be due for its companion channel alone. */
  enabled: boolean;
  delivery_hour: number;
  time_zone: string;
  diary_id: number | null;
  last_sent_on: string | null;
  email: string;
  email_verified: boolean;
}

/** A writer whose email is due, on their clock. */
export interface DueOptInEmail {
  userId: number;
  diaryId: number | null;
  timeZone: string;
  /** The writer's local day (YYYY-MM-DD) the email goes out on. */
  localDate: string;
}

/** What any delivery of the content needs beyond it: the writer's language and quiet mode, and the app. */
export interface OptInDeliveryContext {
  language: EmailLanguage;
  /** The writer turned on quiet mode, so the email leaves out counts. */
  quietMode: boolean;
  frontendUrl: string;
}

/** What an email needs beyond its content: the delivery context, its unsubscribe page, and the one-click address mail apps post to. */
export interface OptInEmailLinks extends OptInDeliveryContext {
  unsubscribeUrl: string;
  oneClickUnsubscribeUrl: string;
}

/**
 * Another way the same content reaches the writer on the same schedule (web push), switched on and off apart
 * from the email: a row is collected when either can go out, and the period counts as sent once either did.
 */
export interface OptInCompanionChannel<TContent> {
  /** Whether the writer can be reached this way now. */
  isReady(userId: number): Promise<boolean>;
  /** Delivers the content and answers whether it reached the writer; never throws. */
  send(content: TContent, due: DueOptInEmail, context: OptInDeliveryContext): Promise<boolean>;
}

interface PendingEmail<TContent> {
  due: DueOptInEmail;
  /** The address, when the email goes out too. */
  email: string | null;
  /** Whether the companion channel goes out too. */
  companion: boolean;
  content: TContent;
}

/**
 * Sends the opt-in emails of one kind that are due: at most one per writer and period of their calendar,
 * only when there is something to send, only to the verified address of a live account. Each email
 * supplies its table, schedule, content and rendering.
 */
export abstract class OptInEmailDeliveryService<TContent> {
  private readonly logger = new Logger(this.constructor.name);
  private readonly unsubscribeSecret: string;

  /** The setting table, one row per writer (or per diary, see `keyColumn`). */
  protected abstract readonly table: string;
  /** The column that names one row of `table`. */
  protected readonly keyColumn: 'user_id' | 'diary_id' = 'user_id';
  protected abstract readonly kind: OptInEmailKind;
  protected abstract readonly schedule: OptInEmailSchedule;
  /** How logs name the email. */
  protected abstract readonly label: string;
  /** The API path the email's one-click unsubscribe header posts to. */
  protected abstract readonly oneClickPath: string;
  /** Another channel for the same content and schedule, or none. */
  protected readonly companion: OptInCompanionChannel<TContent> | null = null;
  /** SQL on the setting row `s` that makes it due for the companion even with the email off; none keeps it to the email's. */
  protected readonly companionDue: string | null = null;

  protected constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
    private readonly nestConfigService: NestConfigService,
  ) {
    this.unsubscribeSecret = getUnsubscribeSecret(nestConfigService);
  }

  /** What the email holds for this writer and day, or null when there is nothing to send. */
  protected abstract collect(due: DueOptInEmail): Promise<TContent | null>;

  protected abstract render(content: TContent, due: DueOptInEmail, links: OptInEmailLinks): RenderedEmail;

  /** Works through every due row in batches and answers how many reminders went out, by email or the companion. */
  async deliverDue(now = new Date()): Promise<number> {
    let sent = 0;
    for (;;) {
      const { claimed, emails } = await this.claimBatch(now);
      for (const email of emails) {
        if (await this.send(email)) sent++;
      }
      if (claimed < DELIVERY_BATCH_SIZE) {
        return sent;
      }
    }
  }

  /**
   * Moves a batch of due rows to their next time and claims the period's email for those who get one.
   * Rows are taken with SKIP LOCKED and `last_sent_on` is written in the same transaction, so overlapping
   * runs, or an hour changed after the period's email, never send a period twice. Emails go out after the commit.
   */
  private claimBatch(now: Date): Promise<{ claimed: number; emails: Array<PendingEmail<TContent>> }> {
    const canSend = this.emailService.isConfigured();
    const dueWhen = this.companionDue ? `(s.enabled OR ${this.companionDue})` : 's.enabled';
    return this.dataSource.transaction(async (manager) => {
      const due = (await manager.query(
        `
          SELECT s.user_id, s.enabled, s.delivery_hour, s.time_zone, s.diary_id,
                 TO_CHAR(s.last_sent_on, 'YYYY-MM-DD') AS last_sent_on, u.email, u.email_verified
          FROM ${this.table} s
          JOIN users u ON u.id = s.user_id
          WHERE ${dueWhen} AND s.next_send_at <= $1 AND u.deleted_at IS NULL
          ORDER BY s.next_send_at
          LIMIT $2
          FOR UPDATE OF s SKIP LOCKED
        `,
        [now, DELIVERY_BATCH_SIZE],
      )) as DueRow[];

      const emails: Array<PendingEmail<TContent>> = [];
      for (const row of due) {
        const timeZone = isValidTimeZone(row.time_zone) ? row.time_zone : 'UTC';
        const localDate = localDateIn(now, timeZone);
        const dueEmail: DueOptInEmail = { userId: row.user_id, diaryId: row.diary_id, timeZone, localDate };
        const fresh = !this.sentInPeriod(row.last_sent_on, localDate);
        const emailing = fresh && canSend && row.enabled && canReceiveEmail(row.email, row.email_verified);
        const companion = fresh && (await this.companionReady(row.user_id));
        const content = emailing || companion ? await this.collect(dueEmail) : null;
        const sending = content !== null;

        await manager.query(
          `
            UPDATE ${this.table}
            SET next_send_at = $2, last_sent_on = CASE WHEN $3 THEN $4::date ELSE last_sent_on END
            WHERE ${this.keyColumn} = $1
          `,
          [row[this.keyColumn], this.schedule.next(now, row.delivery_hour, timeZone), sending, localDate],
        );
        if (sending) {
          emails.push({ due: dueEmail, email: emailing ? row.email : null, companion, content });
        }
      }
      return { claimed: due.length, emails };
    });
  }

  private async companionReady(userId: number): Promise<boolean> {
    return this.companion !== null && (await this.companion.isReady(userId));
  }

  private sentInPeriod(lastSentOn: string | null, localDate: string): boolean {
    return lastSentOn !== null && this.schedule.period(lastSentOn) === this.schedule.period(localDate);
  }

  /**
   * Sends the email and the companion's delivery, each when it is on. Logs only the writer's ID: never the
   * address or anything from the journal.
   */
  private async send({ due, email, companion, content }: PendingEmail<TContent>): Promise<boolean> {
    let context: OptInDeliveryContext;
    try {
      const config = await this.configService.getConfig(due.userId);
      context = {
        language: resolveEmailLanguage(config.language),
        quietMode: config.quietMode === 'true',
        frontendUrl: this.nestConfigService.get<string>('FRONTEND_URL', 'http://localhost:5173'),
      };
    } catch (error) {
      this.logger.warn(`${this.label} for user ${due.userId} failed: ${describeEmailFailure(error)}`);
      return false;
    }
    const emailed = email !== null && (await this.sendEmail(due, email, content, context));
    const delivered = companion && this.companion !== null && (await this.companion.send(content, due, context));
    return emailed || delivered;
  }

  private async sendEmail(due: DueOptInEmail, email: string, content: TContent, context: OptInDeliveryContext): Promise<boolean> {
    try {
      const token = createEmailUnsubscribeToken(this.kind, due.userId, this.unsubscribeSecret);
      const unsubscribeUrl = new URL('/unsubscribe', context.frontendUrl);
      unsubscribeUrl.searchParams.set('token', token);
      const oneClickUrl = new URL(this.oneClickPath, context.frontendUrl);
      oneClickUrl.searchParams.set('token', token);

      await this.emailService.sendRenderedEmail(
        email,
        this.render(content, due, {
          ...context,
          unsubscribeUrl: unsubscribeUrl.toString(),
          oneClickUnsubscribeUrl: oneClickUrl.toString(),
        }),
      );
      return true;
    } catch (error) {
      const reason = describeEmailFailure(error);
      this.logger.warn(`${this.label} email for user ${due.userId} failed: ${reason}`);
      return false;
    }
  }
}
