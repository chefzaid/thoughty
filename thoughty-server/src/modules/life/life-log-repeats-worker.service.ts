import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { AppSettingsService } from '@/common/app-settings';
import { LifeLogRepeatsService } from './life-log-repeats';

const REPEAT_SCAN_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Adds the copies of repeating log items as they fall due, every hour inside the background worker process, never in
 * API replicas; not while read-only maintenance is on. Runs never overlap, and shutting down waits for the current one.
 */
@Injectable()
export class LifeLogRepeatsWorkerService implements OnModuleDestroy {
  private readonly logger = new Logger(LifeLogRepeatsWorkerService.name);
  private timer: ReturnType<typeof setInterval> | null = null;
  private running: Promise<void> | null = null;
  private stopping = false;

  constructor(
    private readonly repeats: LifeLogRepeatsService,
    private readonly appSettings: AppSettingsService,
  ) {}

  async start(): Promise<void> {
    this.logger.log('Starting repeating log items');
    await this.scan();
    if (this.stopping) return;
    this.timer = setInterval(() => {
      void this.scan();
    }, REPEAT_SCAN_INTERVAL_MS);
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
    if (this.stopping || this.running) return this.running ?? Promise.resolve();
    this.running = this.appSettings
      .whileWritable(() => this.repeats.fillDue())
      .then((added) => {
        if (added) this.logger.log(`Added ${added} repeating log items`);
      })
      .catch((error: unknown) => {
        this.logger.error('Failed to add repeating log items', error instanceof Error ? error.stack : undefined);
      })
      .finally(() => {
        this.running = null;
      });
    return this.running;
  }
}
