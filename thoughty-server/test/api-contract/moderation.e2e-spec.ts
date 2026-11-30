import { describeContract, registerWriter } from './contract-suite';
import { createEntry } from './contract-fixtures';
import type { ContractUser } from './contract-client';

interface CasesBody {
  cases: {
    entry: { id: number; content: string; writer: { id: number; username: string; sharingSuspendedUntil: string | null } };
    reasons: { reason: string; count: number }[];
    reporterCount: number;
    severity: string | null;
    aiResults: { status: string }[];
    notes: string[];
  }[];
}

describeContract('moderation', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);
  let owner: ContractUser;
  let carol: ContractUser;
  let aliceEntry = 0;
  let privateEntry = 0;

  beforeAll(async () => {
    owner = await registerWriter(context.client, 'owner_moderation');
    carol = await registerWriter(context.client, 'carol_moderation');
    // The owner grants the role from the command line (`npm run admin:grant`); no route can
    await context.api.dataSource.query('UPDATE users SET is_admin = true WHERE id = $1', [owner.id]);
    aliceEntry = await createEntry(context, context.alice, { text: 'Bring something heavy', visibility: 'public' });
    privateEntry = await createEntry(context, context.alice, { text: 'Mine alone' });
  });

  it('takes one report per reader of an entry they read, never of their own or one they cannot read', async () => {
    const { alice, bob } = context;
    const report = await call('POST /api/entries/{entryId}/report', {
      as: bob,
      params: { entryId: aliceEntry },
      json: { reason: 'violence', note: 'It names a place' },
      status: 201,
    });
    expect(report.body).toEqual({ entryId: aliceEntry, reason: 'violence', reportedAt: expect.any(String) });
    await call('POST /api/entries/{entryId}/report', {
      as: bob,
      params: { entryId: aliceEntry },
      json: { reason: 'hate' },
      status: 409,
      code: 'REPORT_ALREADY_SENT',
    });
    await call('POST /api/entries/{entryId}/report', {
      as: alice,
      params: { entryId: aliceEntry },
      json: { reason: 'spam' },
      status: 400,
      code: 'REPORT_OWN_ENTRY',
    });
    await call('POST /api/entries/{entryId}/report', {
      as: bob,
      params: { entryId: privateEntry },
      json: { reason: 'spam' },
      status: 404,
      code: 'ENTRY_NOT_FOUND',
    });
    await call('POST /api/entries/{entryId}/report', {
      as: carol,
      params: { entryId: aliceEntry },
      json: { reason: 'threats' },
      status: 400,
      code: 'VALIDATION_FAILED',
    });
    await call('POST /api/entries/{entryId}/report', {
      as: carol,
      params: { entryId: aliceEntry },
      json: { reason: 'violence', note: 'n'.repeat(501) },
      status: 400,
      code: 'VALIDATION_FAILED',
    });
    await call('POST /api/entries/{entryId}/report', {
      as: carol,
      params: { entryId: aliceEntry },
      json: { reason: 'violence' },
      status: 201,
    });
  });

  it('keeps the queue and the decisions to admins, whatever the caller sends', async () => {
    for (const as of [context.alice, context.bob]) {
      await call('GET /api/admin/moderation/reports', { as, status: 403, code: 'ADMIN_ONLY' });
      await call('POST /api/admin/moderation/entries/{entryId}/decision', {
        as,
        params: { entryId: aliceEntry },
        json: { outcome: 'dismiss' },
        status: 403,
        code: 'ADMIN_ONLY',
      });
    }
    // The role is never set through the API
    await call('GET /api/admin/moderation/reports', { status: 401, code: 'UNAUTHORIZED' });
    expect(((await call('GET /api/auth/me', { as: context.bob, status: 200 })).body as { isAdmin: boolean }).isAdmin).toBe(false);
    expect(((await call('GET /api/auth/me', { as: owner, status: 200 })).body as { isAdmin: boolean }).isAdmin).toBe(true);
  });

  it('lists the case to the admin without who reported, and with no AI set up, unchecked', async () => {
    const listed = (await call('GET /api/admin/moderation/reports', { as: owner, status: 200 })).body as CasesBody;

    expect(listed.cases).toHaveLength(1);
    const [entryCase] = listed.cases;
    expect(entryCase.entry).toEqual(
      expect.objectContaining({ id: aliceEntry, content: 'Bring something heavy', writer: expect.objectContaining({ id: context.alice.id }) }),
    );
    expect(entryCase.reporterCount).toBe(2);
    expect(entryCase.reasons).toEqual([{ reason: 'violence', count: 2 }]);
    expect(entryCase.severity).toBeNull();
    expect(entryCase.aiResults.map((result) => result.status)).toEqual(['not_checked', 'not_checked']);
    expect(entryCase.notes).toEqual(['It names a place']);
    expect(JSON.stringify(listed)).not.toContain(context.bob.username);
    expect(JSON.stringify(listed)).not.toContain(carol.username);
    expect(context.api.blockedRequests.filter((url) => url.includes('openrouter'))).toEqual([]);
  });

  it('refuses a decision without its actions or with a past date, and upholds one with a suspension', async () => {
    const decide = (json: Record<string, unknown>, status: number, code?: 'MODERATION_ACTION_REQUIRED' | 'MODERATION_DATE_IN_PAST' | 'MODERATION_CASE_NOT_FOUND' | 'VALIDATION_FAILED') =>
      call('POST /api/admin/moderation/entries/{entryId}/decision', {
        as: owner,
        params: { entryId: aliceEntry },
        json,
        status,
        ...(code ? { code } : {}),
      });
    const until = new Date(Date.now() + 7 * 86_400_000).toISOString();
    await decide({ outcome: 'uphold' }, 400, 'MODERATION_ACTION_REQUIRED');
    await decide({ outcome: 'uphold', ban: true, suspendUntil: until }, 400, 'MODERATION_ACTION_REQUIRED');
    await decide({ outcome: 'uphold', suspendUntil: '2020-01-01T00:00:00.000Z' }, 400, 'MODERATION_DATE_IN_PAST');
    await decide({ outcome: 'uphold', hide: 'gone' }, 400, 'VALIDATION_FAILED');

    const decided = await decide({ outcome: 'uphold', privateBy: until, suspendUntil: until }, 200);
    expect(decided.body).toEqual({
      entryId: aliceEntry,
      outcome: 'uphold',
      resolvedReports: 2,
      actions: ['request_private', 'suspend'],
    });
    await decide({ outcome: 'dismiss' }, 404, 'MODERATION_CASE_NOT_FOUND');
    expect(((await call('GET /api/admin/moderation/reports', { as: owner, status: 200 })).body as CasesBody).cases).toEqual([]);
  });

  it('tells the writer in the bell, takes their shared entries out of the feed and refuses their sharing', async () => {
    const { alice, bob } = context;
    const bell = (await call('GET /api/notifications', { as: alice, status: 200 })).body as {
      notifications: { type: string; actor: unknown; moderation: { action: string; reason: string } | null }[];
    };
    const notices = bell.notifications.filter((notification) => notification.type === 'moderation');
    expect(notices.map((notice) => [notice.moderation?.action, notice.moderation?.reason, notice.actor])).toEqual(
      expect.arrayContaining([
        ['request_private', 'violence', null],
        ['suspend', 'violence', null],
      ]),
    );

    const feed = (await call('GET /api/entries/feed', { as: bob, query: { scope: 'community' }, status: 200 })).body as {
      entries: { id: number }[];
    };
    expect(feed.entries.map((entry) => entry.id)).not.toContain(aliceEntry);
    await call('POST /api/entries', {
      as: alice,
      json: { text: 'Out loud again', tags: [], visibility: 'public', format: 'plain' },
      status: 403,
      code: 'SHARING_RESTRICTED',
    });
    // The private journal goes on
    await createEntry(context, alice, { text: 'Still writing for me' });
  });

  it('lifts the suspension for an admin alone, with a note, and the writer may share again at once', async () => {
    const { alice, bob } = context;
    for (const as of [alice, bob]) {
      await call('GET /api/admin/moderation/restricted-writers', { as, status: 403, code: 'ADMIN_ONLY' });
      await call('POST /api/admin/moderation/writers/{writerId}/lift', {
        as,
        params: { writerId: alice.id },
        json: { note: 'Lifting myself' },
        status: 403,
        code: 'ADMIN_ONLY',
      });
    }
    const listed = (await call('GET /api/admin/moderation/restricted-writers', { as: owner, status: 200 })).body as {
      writers: { id: number; sharingSuspendedUntil: string | null; restrictionCase: { action: string; entryId: number } }[];
    };
    expect(listed.writers).toEqual([
      expect.objectContaining({
        id: alice.id,
        sharingSuspendedUntil: expect.any(String),
        restrictionCase: expect.objectContaining({ action: 'suspend', entryId: aliceEntry }),
      }),
    ]);

    const lift = (writerId: number, json: Record<string, unknown>, status: number, code?: 'VALIDATION_FAILED' | 'MODERATION_WRITER_NOT_FOUND' | 'MODERATION_NOTHING_TO_LIFT') =>
      call('POST /api/admin/moderation/writers/{writerId}/lift', {
        as: owner,
        params: { writerId },
        json,
        status,
        ...(code ? { code } : {}),
      });
    await lift(alice.id, {}, 400, 'VALIDATION_FAILED');
    await lift(alice.id, { note: '   ' }, 400, 'VALIDATION_FAILED');
    await lift(999_999, { note: 'Nobody' }, 404, 'MODERATION_WRITER_NOT_FOUND');
    await lift(bob.id, { note: 'Never restricted' }, 409, 'MODERATION_NOTHING_TO_LIFT');
    const lifted = await lift(alice.id, { note: 'Appeal by message upheld' }, 200);
    expect(lifted.body).toEqual({ writerId: alice.id, lifted: ['suspension'], liftedAt: expect.any(String) });
    await lift(alice.id, { note: 'Again' }, 409, 'MODERATION_NOTHING_TO_LIFT');
    expect(((await call('GET /api/admin/moderation/restricted-writers', { as: owner, status: 200 })).body as { writers: unknown[] }).writers).toEqual([]);

    const bell = (await call('GET /api/notifications', { as: alice, status: 200 })).body as {
      notifications: { type: string; entry: unknown; moderation: { action: string } | null }[];
    };
    expect(bell.notifications[0]).toEqual(expect.objectContaining({ type: 'moderation', entry: null, moderation: expect.objectContaining({ action: 'lift' }) }));
    expect(JSON.stringify(bell)).not.toContain('Appeal by message upheld');
    // Sharing is back; the entry the decision asked to make private stays in the feed until its deadline
    await createEntry(context, alice, { text: 'Out loud again', visibility: 'public' });
    const feed = (await call('GET /api/entries/feed', { as: bob, query: { scope: 'community' }, status: 200 })).body as {
      entries: { id: number }[];
    };
    expect(feed.entries.map((entry) => entry.id)).toContain(aliceEntry);
  });
});
