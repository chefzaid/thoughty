import { applyDecorators, SetMetadata } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { APP_LIMITS } from '../app-settings/app-limits';
import { ONE_HOUR_MS } from '../rate-limit.constants';

export const APP_LIMIT_THROTTLE_KEY = 'appLimitThrottle';

/** The limits an admin may change that are rates: so many actions an hour per account. */
export type HourlyAppLimitKey = 'diaryInvitesPerHour' | 'messageRequestsPerHour';

/**
 * The route's rate limit is the hourly limit an admin set in Admin › Limits (its default until then), per account:
 * `AccountThrottlerGuard` reads it through the app settings cache on each request.
 */
export const ThrottleByAppLimit = (key: HourlyAppLimitKey) =>
  applyDecorators(
    Throttle({ default: { limit: APP_LIMITS[key].default, ttl: ONE_HOUR_MS } }),
    SetMetadata(APP_LIMIT_THROTTLE_KEY, key),
  );
