import { AppSettingsService } from '@/common/app-settings';
import { PeriodicWorkerService } from '@/common/worker';

const DELIVERY_SCAN_INTERVAL_MS = 60_000;

/**
 * Sends one kind of opt-in email that is due every minute inside the background worker process, never in
 * API replicas. Runs never overlap, and shutting down waits for the current one. Nothing is sent while read-only
 * maintenance is on: what is due then goes out at the first run after it ends.
 */
export abstract class OptInEmailWorkerService extends PeriodicWorkerService {
  /**
   * @param label how logs name the email, as in "Sent 3 <label> emails".
   */
  protected constructor(
    private readonly deliveryService: { deliverDue(): Promise<number> },
    private readonly label: string,
    appSettings: AppSettingsService,
  ) {
    super(appSettings, DELIVERY_SCAN_INTERVAL_MS);
  }

  protected startMessage(): string {
    return `Starting ${this.label} email delivery`;
  }

  protected failureMessage(): string {
    return `Failed to deliver ${this.label} emails`;
  }

  protected async runOnce(): Promise<void> {
    const sent = await this.deliveryService.deliverDue();
    if (sent) {
      this.logger.log(`Sent ${sent} ${this.label} emails`);
    }
  }
}
