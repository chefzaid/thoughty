import { CanActivate, ExecutionContext, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { apiError } from '../errors/api-error';
import { MAINTENANCE_EXEMPT_KEY } from './allow-during-maintenance.decorator';
import { AppSettingsService } from './app-settings.service';

/** The methods that change something; every other one reads. */
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * While an admin has read-only maintenance on, refuses every write with `503 MAINTENANCE_READ_ONLY` and the admin's
 * message, except the routes in `MAINTENANCE_EXEMPT_OPERATIONS`. Reads go on, and open real-time sockets stay open.
 * The state comes from the app settings cache, so it applies on every replica within 30 seconds of the change (at
 * once on the replica the admin used). Runs after authentication, so a caller without a session still gets `401`.
 */
@Injectable()
export class MaintenanceGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly settings: AppSettingsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return true;
    const { method } = context.switchToHttp().getRequest<{ method: string }>();
    if (!WRITE_METHODS.has(method.toUpperCase())) return true;
    const exempt = this.reflector.getAllAndOverride<boolean | undefined>(MAINTENANCE_EXEMPT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (exempt) return true;
    const maintenance = await this.settings.maintenance();
    if (!maintenance) return true;
    throw apiError(ServiceUnavailableException, 'MAINTENANCE_READ_ONLY', maintenance.message ?? undefined);
  }
}
