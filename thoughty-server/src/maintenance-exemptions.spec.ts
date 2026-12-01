import { MAINTENANCE_EXEMPT_KEY } from './common/app-settings/allow-during-maintenance.decorator';
import { MAINTENANCE_EXEMPT_OPERATIONS } from './common/app-settings/maintenance-exemptions';
import { listHandlers, operationOf } from './route-handlers.test-helpers';

/**
 * The write routes that work during read-only maintenance are exactly the ones `MAINTENANCE_EXEMPT_OPERATIONS` lists
 * (and docs/operations.md repeats), so a route cannot slip in or out of the list unnoticed.
 */
describe('maintenance exemptions', () => {
  const exempt = listHandlers()
    .filter(
      (route) =>
        Reflect.getMetadata(MAINTENANCE_EXEMPT_KEY, route.handler) === true ||
        Reflect.getMetadata(MAINTENANCE_EXEMPT_KEY, route.controller) === true,
    )
    .map(operationOf);
  // Every read works anyway: a controller-wide mark (the admin's settings) covers its read too
  const exemptWrites = exempt.filter((operation) => !operation.startsWith('GET '));

  it('marks exactly the listed write routes with @AllowDuringMaintenance()', () => {
    expect([...exemptWrites].sort()).toEqual([...MAINTENANCE_EXEMPT_OPERATIONS].sort());
    expect(exempt.filter((operation) => operation.startsWith('GET '))).toEqual(['GET /api/admin/settings']);
  });

  it('keeps sign-in, sign-out, token refresh and the admin’s maintenance switch working', () => {
    expect(MAINTENANCE_EXEMPT_OPERATIONS).toEqual(
      expect.arrayContaining(['POST /api/auth/login', 'POST /api/auth/logout', 'POST /api/auth/refresh', 'PUT /api/admin/settings/maintenance']),
    );
  });
});
