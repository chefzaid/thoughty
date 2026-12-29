import { BadGatewayException, BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AiChatHistory, Entry } from '@/database/entities';
import { FeatureFlagsService } from '@/common/feature-flags';
import { ConfigService } from '@/modules/config';
import { LifeMonthService } from '@/modules/life/life-month.service';
import { AiService } from './ai.service';
import { UNTRUSTED_CONTENT_INSTRUCTION } from './untrusted-content';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import { modelDefaultsWith } from './ai-model-defaults.test-helpers';

describe('AiService entry summaries', () => {
  let service: AiService;
  let configService: { getDecryptedConfig: jest.Mock; getConfig: jest.Mock };
  let entryRepository: { findOne: jest.Mock };
  let lifeMonthService: { contextForAi: jest.Mock };
  let featureFlags: { isEnabled: jest.Mock };
  const fetchMock = jest.fn();

  const createService = async (apiKey = 'sk-or-test-key') => {
    process.env.OPENROUTER_API_KEY = apiKey;
    configService = {
      getDecryptedConfig: jest
        .fn()
        .mockImplementation(async (_userId: number, key: string) =>
          key === 'openRouterSummaryModel' ? 'summary/model' : '',
        ),
      getConfig: jest.fn().mockResolvedValue({ lifeTracking: 'true' }),
    };
    entryRepository = {
      findOne: jest.fn().mockResolvedValue({
        id: 10,
        userId: 1,
        diaryId: 2,
        date: '2026-11-21',
        content: 'I made a careful decision after discussing the project with Sam.',
      }),
    };
    lifeMonthService = {
      contextForAi: jest.fn().mockResolvedValue({
        scores: { life: 7.45, areas: [{ areaId: 1, areaName: 'Work', areaIcon: '💼', score: 8.25 }] },
        logs: [{ logId: 5, logName: 'Books', logIcon: '📚', count: 1, titles: ['Dune'] }],
      }),
    };
    featureFlags = { isEnabled: jest.fn().mockResolvedValue(true) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        { provide: ConfigService, useValue: configService },
        { provide: AiModelDefaultsService, useValue: modelDefaultsWith() },
        { provide: LifeMonthService, useValue: lifeMonthService },
        { provide: FeatureFlagsService, useValue: featureFlags },
        { provide: getRepositoryToken(Entry), useValue: entryRepository },
        {
          provide: getRepositoryToken(AiChatHistory),
          useValue: { findOne: jest.fn(), save: jest.fn() },
        },
      ],
    }).compile();

    return module.get<AiService>(AiService);
  };

  beforeEach(async () => {
    service = await createService();
    globalThis.fetch = fetchMock as any;
  });

  afterEach(() => {
    jest.clearAllMocks();
    delete process.env.OPENROUTER_API_KEY;
  });

  it('summarizes the owned entry with bounded include and exclude guidance', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        choices: [{ message: { content: 'A decision followed a careful project discussion.' } }],
      }),
    });

    const result = await service.summarizeEntry(1, {
      entryId: 10,
      includeDetails: 'the decision',
      excludeDetails: 'names',
    });

    expect(result).toEqual({ summary: 'A decision followed a careful project discussion.' });
    expect(entryRepository.findOne).toHaveBeenCalledWith({ where: { id: 10, userId: 1 } });
    expect(configService.getDecryptedConfig).toHaveBeenCalledWith(1, 'openRouterSummaryModel');

    const request = fetchMock.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(String(request.body));
    expect(body.model).toBe('summary/model');
    expect(body.messages[0].content).toContain(UNTRUSTED_CONTENT_INSTRUCTION);
    expect(JSON.parse(body.messages[1].content)).toEqual({
      includeDetails: 'the decision',
      excludeDetails: 'names',
      entry: 'I made a careful decision after discussing the project with Sam.',
    });
  });

  it('rejects entries that are missing, empty, or requested by another user', async () => {
    entryRepository.findOne.mockResolvedValueOnce(null);
    await expect(service.summarizeEntry(2, { entryId: 10 })).rejects.toThrow(NotFoundException);

    entryRepository.findOne.mockResolvedValueOnce({ id: 10, userId: 1, content: '   ' });
    await expect(service.summarizeEntry(1, { entryId: 10 })).rejects.toThrow(BadRequestException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a sealed time capsule until it opens, without calling the model', async () => {
    entryRepository.findOne.mockResolvedValueOnce({ id: 10, userId: 1, content: '', sealedUntil: new Date('2031-01-01T08:00:00Z') });

    await expect(service.summarizeEntry(1, { entryId: 10 })).rejects.toMatchObject({ response: { code: 'ENTRY_SEALED' } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses an entry of a diary with AI off, without calling the model', async () => {
    entryRepository.findOne.mockResolvedValueOnce({ id: 10, userId: 1, content: 'Private', diaryAiOff: true });

    await expect(service.summarizeEntry(1, { entryId: 10 })).rejects.toMatchObject({ response: { code: 'DIARY_AI_OFF' } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('summarizes an entry of a diary that asks each time only with the writer’s consent', async () => {
    entryRepository.findOne.mockResolvedValueOnce({ id: 10, userId: 1, content: 'Private', diaryAiAsk: true });
    await expect(service.summarizeEntry(1, { entryId: 10 })).rejects.toMatchObject({
      status: 403,
      response: { code: 'DIARY_AI_CONSENT_REQUIRED' },
    });
    expect(fetchMock).not.toHaveBeenCalled();

    entryRepository.findOne.mockResolvedValueOnce({ id: 10, userId: 1, content: 'Private', diaryAiAsk: true });
    await expect(service.summarizeEntry(1, { entryId: 10, aiConsent: true })).resolves.toEqual({ summary: expect.any(String) });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects summary requests when OpenRouter is not configured', async () => {
    service = await createService('');

    await expect(service.summarizeEntry(1, { entryId: 10 })).rejects.toThrow(BadRequestException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects failed and empty OpenRouter responses', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, json: jest.fn() });
    await expect(service.summarizeEntry(1, { entryId: 10 })).rejects.toThrow(BadGatewayException);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: jest.fn().mockResolvedValue({ choices: [{ message: { content: '   ' } }] }),
    });
    await expect(service.summarizeEntry(1, { entryId: 10 })).rejects.toThrow(BadGatewayException);
  });

  it('includes non-sensitive Life tracking context around the entry date when includeLife is true and Life tracking is on', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        choices: [{ message: { content: 'A summary with life context.' } }],
      }),
    });

    await expect(service.summarizeEntry(1, { entryId: 10, includeLife: true, aiConsent: true })).resolves.toEqual({
      summary: 'A summary with life context.',
    });
    expect(lifeMonthService.contextForAi).toHaveBeenCalledWith(
      1,
      { from: '2026-11-15', to: '2026-11-21' },
      { consentedDiaryId: 2, entryId: 10 },
    );
    const body = JSON.parse(String((fetchMock.mock.calls[0][1] as RequestInit).body));
    expect(JSON.parse(body.messages[1].content)).toMatchObject({
      lifeTracking: {
        lifeScore: 7.5,
        areaScores: [{ area: 'Work', score: 8.3 }],
        logs: [{ log: 'Books', count: 1, titles: ['Dune'] }],
      },
    });

    // When Life tracking is off, lifeTracking is omitted
    lifeMonthService.contextForAi.mockClear();
    configService.getConfig.mockResolvedValueOnce({ lifeTracking: 'false' });
    await service.summarizeEntry(1, { entryId: 10, includeLife: true });
    expect(lifeMonthService.contextForAi).not.toHaveBeenCalled();
  });
});
