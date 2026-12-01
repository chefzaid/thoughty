import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  const env = { ...process.env };
  const entryQb = {
    innerJoin: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getOne: jest.fn(),
    getExists: jest.fn(),
  };
  const entryRepository = { createQueryBuilder: jest.fn(() => entryQb), query: jest.fn() };
  const reportRepository = { query: jest.fn() };
  const service = (flags = featureFlagsWith()) =>
    new ReportsService(entryRepository as never, reportRepository as never, flags);
  const code = (expected: string) => expect.objectContaining({ response: expect.objectContaining({ code: expected }) });

  beforeEach(() => {
    jest.clearAllMocks();
    entryQb.getOne.mockResolvedValue({ id: 42, userId: 5 });
    reportRepository.query.mockResolvedValue([{ created_at: new Date('2026-11-29T09:00:00Z') }]);
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-shared';
  });

  afterAll(() => {
    process.env = env;
  });

  it('queues a report of an entry the reader sees, for the AI pre-check when it is set up', async () => {
    await expect(service().report(7, 42, { reason: 'violence', note: 'A place and a day' })).resolves.toEqual({
      entryId: 42,
      reason: 'violence',
      reportedAt: '2026-11-29T09:00:00.000Z',
    });
    const [sql, parameters] = reportRepository.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('ON CONFLICT ON CONSTRAINT uq_entry_reports_entry_reporter_subject DO NOTHING');
    expect(parameters).toEqual([42, 7, 'violence', 'A place and a day', 'pending', 'entry']);
    expect(entryRepository.query).not.toHaveBeenCalled();
  });

  it('queues it unchecked without a shared key or with the ai flag off', async () => {
    delete process.env.OPENROUTER_API_KEY;
    await service().report(7, 42, { reason: 'spam' });
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-shared';
    await service(featureFlagsWith({ ai: false })).report(7, 42, { reason: 'spam', note: null });

    expect(reportRepository.query.mock.calls.map(([, parameters]) => (parameters as unknown[]).slice(3, 5))).toEqual([
      [null, 'not_checked'],
      [null, 'not_checked'],
    ]);
  });

  it('refuses the reader’s own entry, a second report, and an entry the feed does not show them', async () => {
    entryQb.getOne.mockResolvedValueOnce({ id: 42, userId: 7 });
    await expect(service().report(7, 42, { reason: 'spam' })).rejects.toEqual(code('REPORT_OWN_ENTRY'));

    reportRepository.query.mockResolvedValueOnce([]);
    await expect(service().report(7, 42, { reason: 'spam' })).rejects.toEqual(code('REPORT_ALREADY_SENT'));

    entryQb.getOne.mockResolvedValueOnce(null);
    entryQb.getExists.mockResolvedValueOnce(false);
    await expect(service().report(7, 99, { reason: 'spam' })).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    expect(reportRepository.query).toHaveBeenCalledTimes(1);
  });

  it('queues a report of the AI chat shared under an entry the reader sees, while it is shared', async () => {
    entryRepository.query.mockResolvedValueOnce([{ id: 3, messages: [], shared_at: new Date() }]);
    await service().report(7, 42, { reason: 'harassment' }, 'ai_chat');

    expect(entryRepository.query).toHaveBeenCalledWith(expect.stringContaining('FROM shared_ai_chats'), [42]);
    expect(reportRepository.query.mock.calls[0][1]).toEqual([42, 7, 'harassment', null, 'pending', 'ai_chat']);

    entryRepository.query.mockResolvedValueOnce([]);
    await expect(service().report(7, 42, { reason: 'spam' }, 'ai_chat')).rejects.toEqual(code('AI_CHAT_NOT_SHARED'));

    entryRepository.query.mockResolvedValueOnce([{ id: 3, messages: [], shared_at: new Date() }]);
    entryQb.getOne.mockResolvedValueOnce({ id: 42, userId: 7 });
    await expect(service().report(7, 42, { reason: 'spam' }, 'ai_chat')).rejects.toEqual(code('REPORT_OWN_ENTRY'));
    expect(reportRepository.query).toHaveBeenCalledTimes(1);
  });
});
