import { Logger, type OnModuleDestroy } from '@nestjs/common';
import { AppSettingsService } from '@/common/app-settings';

/**
 * Runs one periodic background job inside the worker process, never in API replicas, nor while
 * read-only maintenance is on. Runs never overlap, and shutting down waits for the current one.
 */
export abstract class PeriodicWorkerService implements OnModuleDestroy {
  protected readonly logger = new Logger(this.constructor.name);
  private timer: ReturnType<typeof setInterval> | null = null;
  private running: Promise<void> | null = null;
  private stopping = false;

  protected constructor(
    private readonly appSettings: AppSettingsService,
    private readonly intervalMs: number,
  ) {}

  protected abstract startMessage(): string;
  protected abstract failureMessage(): string;
  protected abstract runOnce(): Promise<void>;

  async start(): Promise<void> {
    this.logger.log(this.startMessage());
    await this.scan();
    if (this.stopping) return;
    this.timer = setInterval(() => {
      void this.scan();
    }, this.intervalMs);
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
      .whileWritable(() => this.runOnce())
      .then(() => undefined)
      .catch((error: unknown) => {
        this.logger.error(this.failureMessage(), error instanceof Error ? error.stack : undefined);
      })
      .finally(() => {
        this.running = null;
      });
    return this.running;
  }
}
