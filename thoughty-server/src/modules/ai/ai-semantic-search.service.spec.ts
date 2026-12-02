import { entryInDiarySql } from '@/common/entry-diaries';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Entry } from '@/database/entities';
import { ConfigService } from '@/modules/config';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import { modelDefaultsWith } from './ai-model-defaults.test-helpers';
import { AiSemanticSearchService } from './ai-semantic-search.service';
import { LOCKED_OUT_SQL } from '@/common/content-lock/content-lock.test-helpers';
import { createQueryBuilder } from '@/modules/entries/entries-query.test-helpers';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import { sharedDiaryAccessStub } from '@/modules/shared-diaries/shared-diaries.test-helpers';

describe('AiSemanticSearchService', () => {
  const qb = createQueryBuilder();
  const entryRepository = { createQueryBuilder: jest.fn(() => qb), findAndCount: qb.getManyAndCount };
  const fetchMock = jest.fn();
  let sharedDiaries: ReturnType<typeof sharedDiaryAccessStub>;

  async function createService(apiKey = 'sk-test', model = 'embedding/model', personalKey = '') {
    process.env.OPENROUTER_API_KEY = apiKey;
    process.env.OPENROUTER_EMBEDDING_MODEL = model;
    const module = await Test.createTestingModule({
      providers: [
        AiSemanticSearchService,
        { provide: getRepositoryToken(Entry), useValue: entryRepository },
        { provide: ConfigService, useValue: { getDecryptedConfig: jest.fn(async (_userId: number, key: string) => (key === 'openRouterApiKey' ? personalKey : '')) } },
        { provide: AiModelDefaultsService, useValue: modelDefaultsWith() },
        { provide: SharedDiaryAccessService, useValue: sharedDiaries },
      ],
    }).compile();
    return module.get(AiSemanticSearchService);
  }

  beforeEach(() => {
    jest.clearAllMocks();
    sharedDiaries = sharedDiaryAccessStub([9]);
    globalThis.fetch = fetchMock as never;
  });

  afterEach(() => {
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_EMBEDDING_MODEL;
  });

  it('returns no matches without calling AI when the journal has no eligible entries', async () => {
    entryRepository.findAndCount.mockResolvedValue([[], 0]);
    const service = await createService('');

    await expect(service.search(7, { query: 'career changes', diaryId: 4 })).resolves.toEqual({
      analyzedEntries: 0,
      totalEntries: 0,
      truncated: false,
      matches: [],
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('requires OpenRouter when entries need embedding', async () => {
    entryRepository.findAndCount.mockResolvedValue([[
      { id: 11, content: 'A decision', tags: [] },
    ], 1]);
    const service = await createService('');

    await expect(service.search(7, { query: 'career changes' })).rejects.toThrow(BadRequestException);
  });

  it('searches only loaded owned entries and returns relevance-ranked IDs', async () => {
    entryRepository.findAndCount.mockResolvedValue([[
      { id: 11, content: 'A'.repeat(1300), tags: ['career'] },
      { id: 12, content: 'A quiet weekend', tags: ['rest'] },
    ], 140]);
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        data: [
          { index: 2, embedding: [0, 1] },
          { index: 0, embedding: [1, 0] },
          { index: 1, embedding: [0.9, 0.1] },
        ],
      }),
    });
    const service = await createService();

    const result = await service.search(7, { query: 'changing careers', diaryId: 4 });

    expect(qb.where).toHaveBeenCalledWith('e.user_id = :userId', { userId: 7, sharedDiaryIds: [] });
    expect(qb.andWhere).toHaveBeenCalledWith('(NOT e.diary_ai_off AND NOT e.diary_ai_ask)');
    expect(qb.andWhere).toHaveBeenCalledWith(entryInDiarySql('e', ':diaryId'), { diaryId: 4 });
    expect(qb.andWhere).toHaveBeenCalledWith(LOCKED_OUT_SQL);
    expect(qb.take).toHaveBeenCalledWith(100);
    const requestBody = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    expect(requestBody.model).toBe('embedding/model');
    expect(requestBody.input[0]).toBe('changing careers');
    expect(requestBody.input[1].split('\n')[1]).toHaveLength(1200);
    expect(result).toEqual({
      analyzedEntries: 2,
      totalEntries: 140,
      truncated: true,
      matches: [
        { entryId: 11, score: 0.9939 },
        { entryId: 12, score: 0 },
      ],
    });
  });

  it('reads the diaries shared with the writer under Thoughty’s key, never under the writer’s own', async () => {
    entryRepository.findAndCount.mockResolvedValue([[], 0]);

    await (await createService()).search(7, { query: 'the kite' });
    expect(qb.where).toHaveBeenLastCalledWith(expect.stringContaining('ANY(CAST(:sharedDiaryIds'), { userId: 7, sharedDiaryIds: [9] });

    await (await createService('sk-test', 'embedding/model', 'sk-or-v1-own')).search(7, { query: 'the kite' });
    expect(qb.where).toHaveBeenLastCalledWith('e.user_id = :userId', { userId: 7, sharedDiaryIds: [] });
    expect(sharedDiaries.sharedDiaryIds).toHaveBeenCalledTimes(1);
  });
});
