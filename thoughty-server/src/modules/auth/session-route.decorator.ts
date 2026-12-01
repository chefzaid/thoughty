import { applyDecorators } from '@nestjs/common';
import { AllowDuringMaintenance } from '@/common/app-settings/allow-during-maintenance.decorator';
import { Public } from '@/common/decorators/public.decorator';

/**
 * A route of signing in, out, or keeping a session alive: open without an access token, and working during read-only
 * maintenance (`MAINTENANCE_EXEMPT_OPERATIONS`), so writers can still sign in and read.
 */
export const SessionRoute = () => applyDecorators(Public(), AllowDuringMaintenance());
