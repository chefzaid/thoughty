import { ServiceUnavailableException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { expectApiError } from '../errors/api-error.test-helpers';
import { AllowDuringMaintenance } from './allow-during-maintenance.decorator';
import { appSettingsWith } from './app-settings.test-helpers';
import { MaintenanceGuard } from './maintenance.guard';

class NotesController {
  write() {}

  @AllowDuringMaintenance()
  signIn() {}
}

@AllowDuringMaintenance()
class SettingsController {
  write() {}
}

function contextFor(method: string, controller: { prototype: object } = NotesController, handler = 'write', type = 'http') {
  return {
    getType: () => type,
    getClass: () => controller,
    getHandler: () => (controller.prototype as Record<string, unknown>)[handler],
    switchToHttp: () => ({ getRequest: () => ({ method }) }),
  } as unknown as ExecutionContext;
}

describe('MaintenanceGuard', () => {
  const on = new MaintenanceGuard(new Reflector(), appSettingsWith({ maintenance: { message: 'Back by 10:00 UTC' } }));
  const quiet = new MaintenanceGuard(new Reflector(), appSettingsWith({ maintenance: { message: null } }));
  const off = new MaintenanceGuard(new Reflector(), appSettingsWith());

  it('refuses every write while on, with the admin’s message', async () => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'post']) {
      await expectApiError(on.canActivate(contextFor(method)), ServiceUnavailableException, 'MAINTENANCE_READ_ONLY');
    }
    await expect(on.canActivate(contextFor('POST'))).rejects.toMatchObject({ response: { message: 'Back by 10:00 UTC' } });
    await expect(quiet.canActivate(contextFor('POST'))).rejects.toMatchObject({
      response: { message: 'Thoughty is read-only for maintenance right now; try again later' },
    });
  });

  it('lets reads, exempt routes and other contexts through while on', async () => {
    await expect(on.canActivate(contextFor('GET'))).resolves.toBe(true);
    await expect(on.canActivate(contextFor('HEAD'))).resolves.toBe(true);
    await expect(on.canActivate(contextFor('POST', NotesController, 'signIn'))).resolves.toBe(true);
    await expect(on.canActivate(contextFor('PUT', SettingsController))).resolves.toBe(true);
    await expect(on.canActivate(contextFor('POST', NotesController, 'write', 'ws'))).resolves.toBe(true);
  });

  it('lets every write through while off', async () => {
    await expect(off.canActivate(contextFor('DELETE'))).resolves.toBe(true);
  });
});
