import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AiChatHistory, Entry } from '@/database/entities';
import { ConfigService } from '@/modules/config';
import { AiService } from './ai.service';
import { UNTRUSTED_CONTENT_INSTRUCTION } from './untrusted-content';
import { asUnlocked, LOCKED_OUT_WHERE } from '@/common/content-lock/content-lock.test-helpers';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import { modelDefaultsWith } from './ai-model-defaults.test-helpers';

describe('AiService inspiration', () => {
  let service: AiService;
  let configService: { getDecryptedConfig: jest.Mock };
  let entryRepository: { find: jest.Mock; findOne: jest.Mock };
  const fetchMock = jest.fn();

  const createService = async (apiKey = 'sk-or-test-key') => {
    process.env.OPENROUTER_API_KEY = apiKey;
    configService = {
      getDecryptedConfig: jest
        .fn()
        .mockImplementation(async (_userId: number, key: string) =>
          key === 'openRouterPromptModel' ? 'prompt/model' : '',
        ),
    };
    entryRepository = {
      find: jest.fn().mockResolvedValue([
        { tags: ['focus', 'writing'] },
        { tags: ['work', 'focus'] },
        { tags: [] },
      ]),
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        { provide: ConfigService, useValue: configService },
        { provide: AiModelDefaultsService, useValue: modelDefaultsWith() },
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

  it('asks one question grounded in the tags of the selected diary', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        choices: [
          {
            message: {
              content: '"What does protecting your focus cost you at work?"',
            },
          },
        ],
      }),
    });

    const result = await service.generateInspiration(1, { diaryId: 4 });

    expect(result).toEqual({ question: 'What does protecting your focus cost you at work?' });
    expect(entryRepository.find).toHaveBeenCalledWith({
      where: { userId: 1, ...LOCKED_OUT_WHERE, diaryAiOff: false, diaryAiAsk: false, id: expect.objectContaining({ _type: 'raw', _objectLiteralParameters: { inDiaryId: 4 } }) },
      select: { tags: true },
      order: { date: 'DESC', index: 'DESC' },
      take: 200,
    });
    expect(configService.getDecryptedConfig).toHaveBeenCalledWith(1, 'openRouterPromptModel');

    const request = fetchMock.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(String(request.body));
    expect(body.model).toBe('prompt/model');
    expect(body.messages[0].content).toContain('one deep, reflective question');
    expect(body.messages[0].content).toContain(UNTRUSTED_CONTENT_INSTRUCTION);
    expect(JSON.parse(body.messages[1].content)).toEqual({
      themes: [
        { tag: 'focus', count: 2 },
        { tag: 'work', count: 1 },
        { tag: 'writing', count: 1 },
      ],
      recentThemes: ['focus', 'writing', 'work'],
    });
    expect(body.messages[1].content).not.toContain('content');
  });

  it('uses all of the user history when no diary is selected', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        choices: [{ message: { content: 'What are you noticing lately?' } }],
      }),
    });

    await service.generateInspiration(7, {});

    expect(entryRepository.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 7, ...LOCKED_OUT_WHERE, diaryAiOff: false, diaryAiAsk: false },
      }),
    );

    // An unlocked request reads the tags of locked entries too, never those of a diary with AI off
    await asUnlocked(7, () => service.generateInspiration(7, {}));
    expect(entryRepository.find).toHaveBeenLastCalledWith(expect.objectContaining({ where: { userId: 7, diaryAiOff: false, diaryAiAsk: false } }));
  });

  it('requires tagged entries before contacting OpenRouter', async () => {
    entryRepository.find.mockResolvedValue([{ tags: [] }]);

    await expect(service.generateInspiration(1, {})).rejects.toThrow(BadRequestException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('requires an OpenRouter API key', async () => {
    service = await createService('');

    await expect(service.generateInspiration(1, {})).rejects.toThrow(BadRequestException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects failed and empty OpenRouter responses', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, json: jest.fn() });
    await expect(service.generateInspiration(1, {})).rejects.toThrow(BadGatewayException);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: jest.fn().mockResolvedValue({ choices: [{ message: { content: '  ' } }] }),
    });
    await expect(service.generateInspiration(1, {})).rejects.toThrow(BadGatewayException);
  });
});
