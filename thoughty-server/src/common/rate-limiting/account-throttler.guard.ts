import { Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  InjectThrottlerOptions,
  InjectThrottlerStorage,
  ThrottlerGuard,
  type ThrottlerModuleOptions,
  type ThrottlerRequest,
  type ThrottlerStorage,
} from '@nestjs/throttler';
import type { AppLimitKey } from '../app-settings/app-limits';
import { AppSettingsService } from '../app-settings/app-settings.service';
import type { AuthenticatedUser } from '../decorators';
import { APP_LIMIT_THROTTLE_KEY } from './throttle-by-app-limit.decorator';
import { ADDRESS_CEILING_FACTOR } from '../rate-limit.constants';
import { countAgainst } from './throttle-key';

/**
 * The account the global JWT guard verified for this request, or null when it is signed out. Only that
 * guard's `request.user` counts: it is set from a verified access token, never from what the client sends,
 * and a public route (which that guard lets through without reading any token) is always signed out here.
 */
function signedInAccount(request: { user?: Partial<AuthenticatedUser> }): number | null {
  const userId = request.user?.userId;
  return typeof userId === 'number' && Number.isSafeInteger(userId) ? userId : null;
}

/**
 * The global rate limit (`RATE_LIMITS`, each route's `@Throttle` included), counted per account for a
 * signed-in request and per address otherwise.
 *
 * - Signed out: the route's limit per address (`req.ip`, behind the proxies `TRUST_PROXY` trusts), as before.
 * - Signed in: the route's limit per account, so writers behind one address (an office, a school, a
 *   carrier's NAT) do not use up each other's; and every signed-in request from one address counts against
 *   `ADDRESS_CEILING_FACTOR` times the limit, so many accounts at one address cannot multiply it without end.
 *   A request its account's limit refuses is not counted against the address, so one writer over their own
 *   limit cannot lock out the others there.
 *
 * A route marked `@ThrottleByAppLimit(key)` counts against the limit an admin set (Admin › Limits) rather than its
 * default, read through the app settings cache.
 *
 * A refused request answers `429 RATE_LIMITED` with `Retry-After` (seconds); the `X-RateLimit-*` headers of
 * an accepted one describe the account's own budget. It must run after the global JWT guard.
 */
@Injectable()
export class AccountThrottlerGuard extends ThrottlerGuard {
  constructor(
    @InjectThrottlerOptions() options: ThrottlerModuleOptions,
    @InjectThrottlerStorage() storageService: ThrottlerStorage,
    reflector: Reflector,
    private readonly appSettings: AppSettingsService,
  ) {
    super(options, storageService, reflector);
  }

  protected override async handleRequest(requestProps: ThrottlerRequest): Promise<boolean> {
    const appLimit = this.reflector.getAllAndOverride<AppLimitKey | undefined>(APP_LIMIT_THROTTLE_KEY, [
      requestProps.context.getHandler(),
      requestProps.context.getClass(),
    ]);
    const limit = appLimit ? await this.appSettings.limit(appLimit) : requestProps.limit;
    return this.countRequest({ ...requestProps, limit });
  }

  private async countRequest(requestProps: ThrottlerRequest): Promise<boolean> {
    const { context, limit, ttl, throttler, getTracker, generateKey } = requestProps;
    const { req } = this.getRequestResponse(context);
    const account = signedInAccount(req);
    if (account === null) {
      return super.handleRequest(requestProps);
    }
    await super.handleRequest({ ...requestProps, getTracker: () => `account:${account}` });
    const name = throttler.name ?? 'default';
    const ceilingKey = generateKey(context, `accounts-at:${await getTracker(req, context)}`, name);
    return countAgainst(this.storageService, context, ceilingKey, { limit: limit * ADDRESS_CEILING_FACTOR, ttl }, name);
  }
}
