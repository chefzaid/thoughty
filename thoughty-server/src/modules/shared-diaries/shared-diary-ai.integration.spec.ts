import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { AiChatHistory, AppSetting, Diary, Entry, SharedAiChat, Setting } from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { AiDiaryGateService } from '@/modules/ai/ai-diary-gate.service';
import { AiJournalRetagService } from '@/modules/ai/ai-journal-retag.service';
import { AiModelDefaultsService } from '@/modules/ai/ai-model-defaults.service';
import { AppSettingsCacheService } from '@/common/app-settings';
import { AiService } from '@/modules/ai/ai.service';
import { ConfigService } from '@/modules/config/config.service';
import { EntryTaggingService } from '@/modules/entries/entry-tagging.service';
import { SharedAiChatsService } from '@/modules/shared-ai-chats/shared-ai-chats.service';
import { DiaryInvitesService } from './diary-invites.service';
import { DiaryMembersService } from './diary-members.service';
import { sharedDiaryAccessOn } from './shared-diaries.test-helpers';

/**
 * AI on an entry is its author's (ADR 0026): every AI route that names an entry answers another member's entry of a
 * shared diary as if it did not exist, and a whole-journal AI action never changes it. A shared diary's AI mode is
 * its owner's, for its co-writers' own text too. ana owns Family, shared with ben; zoe is no member.
 */
describePostgres('PostgreSQL AI on shared diaries’ entries', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let ai: AiService;
  let config: ConfigService;
  let modelDefaults: AiModelDefaultsService;
  const ids = { ana: 0, ben: 0, zoe: 0 };
  let family = 0;
  let bensEntry = 0;
  let anasEntry = 0;

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(
        `INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local') RETURNING id`,
        [name, `${name}@example.com`],
      );
      await dataSource.getRepository(Diary).save({ userId: ids[name], name: 'Mine', isDefault: true, position: 0 });
    }
    await query(`INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved'), ($2, $1, 'approved')`, [
      ids.ana,
      ids.ben,
    ]);
    family = (await dataSource.getRepository(Diary).save({ userId: ids.ana, name: 'Family', position: 1 })).id;
    const members = new DiaryMembersService(dataSource, appSettingsWith());
    await members.invite(ids.ana, family, ids.ben);
    await new DiaryInvitesService(dataSource, members).accept(ids.ben, family);

    const insert = async (userId: number, content: string) => {
      const [{ id }] = await query(
        `INSERT INTO entries (user_id, diary_id, date, content, tags, visibility) VALUES ($1, $2, '2026-11-20', $3, '{kite}', 'public')
         RETURNING id`,
        [userId, family, content],
      );
      return Number(id);
    };
    bensEntry = await insert(ids.ben, 'Ben mended the kite');
    anasEntry = await insert(ids.ana, 'Ana flew the kite');
    // Each writer once talked with AI about their own entry
    await query(
      `INSERT INTO ai_chat_histories (user_id, entry_id, messages) VALUES ($1, $2, '[{"role":"user","content":"Why?"}]')`,
      [ids.ben, bensEntry],
    );

    config = new ConfigService(dataSource.getRepository(Setting));
    modelDefaults = new AiModelDefaultsService(new AppSettingsCacheService(dataSource.getRepository(AppSetting)));
    ai = new AiService(config, dataSource.getRepository(Entry), dataSource.getRepository(AiChatHistory), modelDefaults);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  it('answers another member’s entry as missing on every AI route that names an entry, both ways', async () => {
    for (const [reader, entryId] of [[ids.ana, bensEntry], [ids.ben, anasEntry], [ids.zoe, bensEntry]] as const) {
      await expectApiError(ai.summarizeEntry(reader, { entryId }), NotFoundException, 'ENTRY_NOT_FOUND');
      await expectApiError(
        ai.chat(reader, { entryId, entryContent: 'Ben mended the kite', messages: [{ role: 'user', content: 'Why?' }] }),
        NotFoundException,
        'ENTRY_NOT_FOUND',
      );
      await expectApiError(ai.getChatHistory(reader, entryId), NotFoundException, 'ENTRY_NOT_FOUND');
      const sharedChats = new SharedAiChatsService(dataSource.getRepository(Entry), dataSource.getRepository(SharedAiChat));
      await expectApiError(sharedChats.state(reader, entryId), NotFoundException, 'ENTRY_NOT_FOUND');
      await expectApiError(sharedChats.share(reader, entryId), NotFoundException, 'ENTRY_NOT_FOUND');
      await expectApiError(sharedChats.unshare(reader, entryId), NotFoundException, 'ENTRY_NOT_FOUND');
    }
    // The author still reaches their own
    await expect(ai.getChatHistory(ids.ben, bensEntry)).resolves.toEqual(expect.objectContaining({ entryId: bensEntry }));
    expect(await query('SELECT COUNT(*)::int AS n FROM shared_ai_chats')).toEqual([{ n: 0 }]);
  });

  it('applies a reviewed retag plan to the writer’s own entries only', async () => {
    const retag = new AiJournalRetagService(config, dataSource.getRepository(Entry), modelDefaults, { reporter: () => undefined } as never);

    await expectApiError(
      retag.applyPlan(ids.ana, { mode: 'replace', assignments: [{ entryId: bensEntry, tags: ['stolen'] }] }),
      BadRequestException,
      'ENTRIES_NOT_FOUND',
    );
    await expectApiError(
      retag.applyPlan(ids.ana, { mode: 'replace', assignments: [{ entryId: anasEntry, tags: ['sky'] }, { entryId: bensEntry, tags: ['sky'] }] }),
      BadRequestException,
      'ENTRIES_NOT_FOUND',
    );
    const rows = (await query('SELECT id, tags FROM entries WHERE id = ANY($1::int[]) ORDER BY id', [[bensEntry, anasEntry]])) as {
      tags: string[];
    }[];
    expect(rows.map((row) => row.tags)).toEqual([['kite'], ['kite']]);
  });

  it('reads a shared diary’s AI mode, its owner’s, for its co-writers’ text, and refuses a diary the writer is not in', async () => {
    const gate = new AiDiaryGateService(dataSource.getRepository(Diary), sharedDiaryAccessOn(dataSource));
    await expect(gate.assertTextAiAllowed(ids.ben, family)).resolves.toBeUndefined();
    await expectApiError(gate.assertTextAiAllowed(ids.zoe, family), NotFoundException, 'DIARY_NOT_FOUND');

    await query(`UPDATE diaries SET ai_mode = 'off' WHERE id = $1`, [family]);
    await expectApiError(gate.assertTextAiAllowed(ids.ben, family), ForbiddenException, 'DIARY_AI_OFF');
    // Shared diaries off: the diary is ana's alone again
    const flagOff = new AiDiaryGateService(dataSource.getRepository(Diary), sharedDiaryAccessOn(dataSource, { sharedDiaries: false }));
    await expectApiError(flagOff.assertTextAiAllowed(ids.ben, family), NotFoundException, 'DIARY_NOT_FOUND');

    // Saving their own entry there, ben's tags come from no AI while the owner keeps AI off
    await config.updateConfig(ids.ben, { autoTagMaxTags: '3' });
    const autoTagEntry = jest.fn().mockResolvedValue(['sky']);
    const tagging = new EntryTaggingService(config, { autoTagEntry } as never, featureFlagsWith(), dataSource.getRepository(Diary));
    await expect(tagging.resolveSavedTags(ids.ben, 'Ben flew it too', ['kite'], family)).resolves.toEqual(['kite']);
    expect(autoTagEntry).not.toHaveBeenCalled();
    await query(`UPDATE diaries SET ai_mode = 'on' WHERE id = $1`, [family]);
    await expect(tagging.resolveSavedTags(ids.ben, 'Ben flew it too', ['kite'], family)).resolves.toEqual(['kite', 'sky']);
  });
});
