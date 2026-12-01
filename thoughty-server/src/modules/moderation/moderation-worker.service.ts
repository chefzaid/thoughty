import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { AppSettingsService } from '@/common/app-settings';
import { ModerationQueueService } from './moderation-queue.service';

/** How often the worker pre-checks new reports and hides entries whose deadline passed. */
export const MODERATION_SCAN_INTERVAL_MS = 60 * 1000;

/** Runs the moderation queue inside the background worker process, never in API replicas, nor during maintenance. */
@Injectable()
export class ModerationWorkerService implements OnModuleDestroy {
  private readonly logger = new Logger(ModerationWorkerService.name);
  private timer: ReturnType<typeof setInterval> | null = null;
  private running: Promise<void> | null = null;
  private stopping = false;

  constructor(
    private readonly queue: ModerationQueueService,
    private readonly appSettings: AppSettingsService,
  ) {}

  async start(): Promise<void> {
    this.logger.log('Starting the moderation queue');
    await this.scan();
    if (this.stopping) return;
    this.timer = setInterval(() => {
      void this.scan();
    }, MODERATION_SCAN_INTERVAL_MS);
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping = true;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    await this.running;
  }

  private scan(): Promise<void> {
    if (this.stopping || this.running) {
      return this.running ?? Promise.resolve();
    }
    this.running = this.appSettings
      .whileWritable(() => this.run())
      .then(() => undefined)
      .catch((error: unknown) => {
        this.logger.error('Moderation queue run failed', error instanceof Error ? error.stack : undefined);
      })
      .finally(() => {
        this.running = null;
      });
    return this.running;
  }

  private async run(): Promise<void> {
    const checked = await this.queue.precheckPending();
    if (checked > 0) this.logger.log(`Pre-checked ${checked} reports`);
    const { hidden } = await this.queue.hideOverdue();
    if (hidden > 0) this.logger.log(`Hid ${hidden} entries still shared after their deadline`);
  }
}
