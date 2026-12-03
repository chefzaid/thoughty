import { describeContract, CONTRACT_PASSWORD, readRefreshCookie, registerWriter } from './contract-suite';
import { createEntry, PNG_PIXEL } from './contract-fixtures';
import type { ContractUser } from './contract-client';

interface AppStatus {
  announcement: { id: string; en: string; fr: string; es: string; severity: string; dismissed: boolean } | null;
  maintenance: { readOnly: boolean; message: string | null };
  limits: Record<string, number>;
}

interface AdminSettings {
  announcement: { id: string; showing: boolean; updatedBy: string | null } | null;
  maintenance: { readOnly: boolean; message: string | null; updatedBy: string | null };
  limits: { key: string; value: number; default: number; min: number; max: number; overridden: boolean }[];
  cacheSeconds: number;
}

const MIB = 1024 * 1024;
/** A PNG's bytes padded past `size`, which the upload route takes by its declared type. */
const pngOf = (size: number) => Buffer.concat([PNG_PIXEL, Buffer.alloc(size - PNG_PIXEL.length)]);

describeContract('app-settings', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);
  let owner: ContractUser;

  beforeAll(async () => {
    owner = await registerWriter(context.client, 'owner_settings');
    // The owner grants the role from the command line (`npm run admin:grant`); no route can
    await context.api.dataSource.query('UPDATE users SET is_admin = true WHERE id = $1', [owner.id]);
  });

  const status = async (as: ContractUser) => (await call('GET /api/app-status', { as, status: 200 })).body as AppStatus;
  const logged = () =>
    context.api.dataSource.query(`SELECT action, setting, note FROM admin_actions WHERE admin_id = $1 ORDER BY id`, [owner.id]) as Promise<unknown[]>;

  it('refuses every app settings route to a writer who is not an admin', async () => {
    const refused = { as: context.bob, status: 403, code: 'ADMIN_ONLY' } as const;
    await call('GET /api/admin/settings', refused);
    await call('PUT /api/admin/settings/announcement', { ...refused, json: { en: 'Hi', fr: '' } });
    await call('POST /api/admin/settings/announcement/unpublish', { ...refused, json: {} });
    await call('PUT /api/admin/settings/maintenance', { ...refused, json: { readOnly: true } });
    await call('PUT /api/admin/settings/limits/{key}', { ...refused, params: { key: 'pushDevices' }, json: { value: 3 } });
    await call('POST /api/admin/settings/limits/{key}/reset', { ...refused, params: { key: 'pushDevices' }, json: {} });
  });

  it('publishes an announcement each writer can dismiss, which shows again once a new one is published', async () => {
    const { alice, bob } = context;
    expect(await status(alice)).toEqual(expect.objectContaining({ announcement: null, maintenance: { readOnly: false, message: null, since: null } }));

    await call('PUT /api/admin/settings/announcement', { as: owner, json: { en: '', fr: ' ', es: '' }, status: 400, code: 'VALIDATION_FAILED' });
    await call('PUT /api/admin/settings/announcement', { as: owner, json: { en: 'x'.repeat(501), fr: '' }, status: 400, code: 'VALIDATION_FAILED' });
    await call('PUT /api/admin/settings/announcement', { as: owner, json: { en: 'Hi', fr: '', endsAt: '2020-01-01T00:00:00Z' }, status: 400, code: 'VALIDATION_FAILED' });
    const published = (await call('PUT /api/admin/settings/announcement', {
      as: owner,
      json: { en: '<b>Read-only</b> on Sunday', fr: '', severity: 'warning', note: 'Upgrade' },
      status: 200,
    })).body as AdminSettings;
    expect(published.announcement).toEqual(expect.objectContaining({ showing: true, updatedBy: 'owner_settings' }));

    const first = (await status(alice)).announcement!;
    // Stored and served as plain text, never as markup
    expect(first).toEqual(expect.objectContaining({ en: '<b>Read-only</b> on Sunday', fr: '', es: '', severity: 'warning', dismissed: false }));
    await call('PUT /api/app-status/announcement/dismissal', { as: alice, json: { id: 'not-an-id' }, status: 400, code: 'VALIDATION_FAILED' });
    await call('PUT /api/app-status/announcement/dismissal', {
      as: alice,
      json: { id: '11111111-2222-4333-8444-555555555555' },
      status: 404,
      code: 'ANNOUNCEMENT_NOT_FOUND',
    });
    expect((await call('PUT /api/app-status/announcement/dismissal', { as: alice, json: { id: first.id }, status: 200 })).body).toEqual({ id: first.id, dismissed: true });
    expect((await status(alice)).announcement?.dismissed).toBe(true);
    expect((await status(bob)).announcement?.dismissed).toBe(false);

    await call('PUT /api/admin/settings/announcement', { as: owner, json: { en: 'Back to normal', fr: 'Tout est rétabli' }, status: 200 });
    const second = (await status(alice)).announcement!;
    expect(second.id).not.toBe(first.id);
    expect(second.dismissed).toBe(false);
    expect(second).toEqual(expect.objectContaining({ en: 'Back to normal', fr: 'Tout est rétabli', es: '' }));
    // A Spanish text alone is enough, and every writer reads the three
    await call('PUT /api/admin/settings/announcement', { as: owner, json: { en: '', fr: '', es: 'Todo vuelve a funcionar' }, status: 200 });
    expect((await status(bob)).announcement).toEqual(expect.objectContaining({ en: '', fr: '', es: 'Todo vuelve a funcionar' }));

    await call('POST /api/admin/settings/announcement/unpublish', { as: owner, json: {}, status: 200 });
    expect((await status(alice)).announcement).toBeNull();
    await call('POST /api/admin/settings/announcement/unpublish', { as: owner, json: {}, status: 409, code: 'ADMIN_ANNOUNCEMENT_NONE' });
    expect(await logged()).toEqual([
      { action: 'banner_publish', setting: 'announcement', note: 'Upgrade' },
      { action: 'banner_publish', setting: 'announcement', note: null },
      { action: 'banner_publish', setting: 'announcement', note: null },
      { action: 'banner_unpublish', setting: 'announcement', note: null },
    ]);
  });

  it('makes the API read-only, but for sign-in, sign-out, token refresh, reads and the admin’s own switch', async () => {
    const { alice } = context;
    const entryId = await createEntry(context, alice, { text: 'Before the upgrade' });
    await call('PUT /api/admin/settings/maintenance', { as: owner, json: { readOnly: true, message: 'Back by 10:00 UTC', note: 'Migration' }, status: 200 });
    expect((await status(alice)).maintenance).toEqual(expect.objectContaining({ readOnly: true, message: 'Back by 10:00 UTC' }));

    // Writes are refused with the admin's message
    const refused = await call('POST /api/entries', {
      as: alice,
      json: { text: 'During', tags: [], date: '2026-12-01', visibility: 'private', format: 'plain' },
      status: 503,
      code: 'MAINTENANCE_READ_ONLY',
    });
    expect((refused.body as { message: string }).message).toBe('Back by 10:00 UTC');
    await call('DELETE /api/entries/{id}', { as: alice, params: { id: entryId }, status: 503, code: 'MAINTENANCE_READ_ONLY' });
    await call('PUT /api/app-status/announcement/dismissal', { as: alice, json: { id: '11111111-2222-4333-8444-555555555555' }, status: 503, code: 'MAINTENANCE_READ_ONLY' });
    // A request without a session still learns it must sign in first
    await call('POST /api/entries', { json: { text: 'x' }, status: 401, code: 'UNAUTHORIZED' });

    // Reads go on
    await call('GET /api/entries/{id}/history', { as: alice, params: { id: entryId }, status: 200 });
    await call('GET /api/entries', { as: alice, status: 200 });
    // Signing in, refreshing and signing out keep working
    const signedIn = await call('POST /api/auth/login', { json: { identifier: alice.email, password: CONTRACT_PASSWORD, website: '' }, status: 200 });
    const cookie = readRefreshCookie(signedIn.headers['set-cookie']);
    const refreshed = await call('POST /api/auth/refresh', { headers: { Cookie: cookie }, status: 200 });
    await call('POST /api/auth/logout', { headers: { Cookie: readRefreshCookie(refreshed.headers['set-cookie']) }, status: 200 });

    // The admin changes the message, then opens the API again
    await call('PUT /api/admin/settings/maintenance', { as: owner, json: { readOnly: true }, status: 200 });
    expect((await status(alice)).maintenance.message).toBeNull();
    await call('PUT /api/admin/settings/maintenance', { as: owner, json: { readOnly: false }, status: 200 });
    await call('PUT /api/admin/settings/maintenance', { as: owner, json: { readOnly: false }, status: 409, code: 'ADMIN_MAINTENANCE_UNCHANGED' });
    await createEntry(context, alice, { text: 'After the upgrade' });
  });

  it('sets a limit within its bounds, applies it to new actions only, and resets it', async () => {
    const { alice } = context;
    const settings = (await call('GET /api/admin/settings', { as: owner, status: 200 })).body as AdminSettings;
    expect(settings.cacheSeconds).toBe(30);
    expect(settings.limits.find((limit) => limit.key === 'uploadFileMb')).toEqual(
      expect.objectContaining({ value: 5, default: 5, min: 1, max: 10, overridden: false }),
    );
    const kept = (await call('POST /api/attachments/upload', {
      as: alice,
      multipart: { files: [{ field: 'file', buffer: pngOf(2 * MIB), filename: 'big.png', contentType: 'image/png' }] },
      status: 201,
    })).body as { stored_filename: string };

    const setLimit = (key: string, value: number, statusCode: number) =>
      call('PUT /api/admin/settings/limits/{key}', { as: owner, params: { key }, json: { value }, status: statusCode, ...(statusCode === 400 ? { code: 'ADMIN_LIMIT_OUT_OF_RANGE' as const } : {}) });
    await setLimit('uploadFileMb', 0, 400);
    await setLimit('uploadFileMb', 11, 400);
    await call('PUT /api/admin/settings/limits/{key}', { as: owner, params: { key: 'nothing' }, json: { value: 3 }, status: 400, code: 'VALIDATION_FAILED' });
    const lowered = (await setLimit('uploadFileMb', 1, 200)).body as AdminSettings;
    expect(lowered.limits.find((limit) => limit.key === 'uploadFileMb')).toEqual(expect.objectContaining({ value: 1, overridden: true }));
    expect((await status(alice)).limits.uploadFileMb).toBe(1);

    // A new file over the lowered limit is refused; the larger one taken before stays
    await call('POST /api/attachments/upload', {
      as: alice,
      multipart: { files: [{ field: 'file', buffer: pngOf(2 * MIB), filename: 'again.png', contentType: 'image/png' }] },
      status: 400,
      code: 'ATTACHMENT_TOO_LARGE',
    });
    await call('GET /api/attachments/file/{filename}', { as: alice, params: { filename: kept.stored_filename }, status: 200, binary: true, contentType: /^image\/png/ });

    await call('POST /api/admin/settings/limits/{key}/reset', { as: owner, params: { key: 'uploadFileMb' }, json: { note: 'Back to normal' }, status: 200 });
    await call('POST /api/admin/settings/limits/{key}/reset', { as: owner, params: { key: 'uploadFileMb' }, json: {}, status: 409, code: 'ADMIN_LIMIT_NOT_OVERRIDDEN' });
    expect((await status(alice)).limits.uploadFileMb).toBe(5);
  });
});
