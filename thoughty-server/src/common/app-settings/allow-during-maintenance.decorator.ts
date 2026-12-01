import { SetMetadata } from '@nestjs/common';

export const MAINTENANCE_EXEMPT_KEY = 'maintenanceExempt';

/**
 * Lets a write route (or every route of a controller) through while read-only maintenance is on. Only the routes in
 * `MAINTENANCE_EXEMPT_OPERATIONS` carry it; a spec checks that the two agree.
 */
export const AllowDuringMaintenance = () => SetMetadata(MAINTENANCE_EXEMPT_KEY, true);
