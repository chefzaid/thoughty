import { Test, TestingModule } from '@nestjs/testing';
import { EntryDiscoveryController } from './entry-discovery.controller';
import { EntriesService } from './entries.service';

describe('EntryDiscoveryController', () => {
  let controller: EntryDiscoveryController;
  let entriesService: Record<string, jest.Mock>;
  const mockUser = { userId: 1, email: 'test@example.com' };

  beforeEach(async () => {
    entriesService = {
      getDates: jest.fn(),
      getCalendarMonth: jest.fn(),
      getOpenTasks: jest.fn(),
      getRandomEntry: jest.fn(),
      getComfortReads: jest.fn(),
      readEntry: jest.fn(),
      getFirstEntry: jest.fn(),
      getEntryByDate: jest.fn(),
      getHighlights: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EntryDiscoveryController],
      providers: [{ provide: EntriesService, useValue: entriesService }],
    }).compile();

    controller = module.get<EntryDiscoveryController>(EntryDiscoveryController);
  });

  it('delegates getDates to entriesService', async () => {
    const expected = { dates: ['2024-01-15'] };
    entriesService.getDates.mockResolvedValue(expected);

    await expect(controller.getDates(mockUser as any)).resolves.toBe(expected);
    expect(entriesService.getDates).toHaveBeenCalledWith(1);
  });

  it('delegates getCalendarMonth to entriesService', async () => {
    const query = { month: '2026-10', diaryId: 2 } as any;
    const expected = { month: '2026-10', entries: [] };
    entriesService.getCalendarMonth.mockResolvedValue(expected);

    await expect(controller.getCalendarMonth(mockUser as any, query)).resolves.toBe(expected);
    expect(entriesService.getCalendarMonth).toHaveBeenCalledWith(1, query);
  });

  it('delegates getOpenTasks to entriesService', async () => {
    const query = { diaryId: 2, page: 1, limit: 50 };
    const expected = { tasks: [], total: 0, page: 1, totalPages: 0 };
    entriesService.getOpenTasks.mockResolvedValue(expected);

    await expect(controller.getOpenTasks(mockUser as any, query)).resolves.toBe(expected);
    expect(entriesService.getOpenTasks).toHaveBeenCalledWith(1, query);
  });

  it('delegates getRandomEntry to entriesService', async () => {
    const query = { personId: 5, excludeId: 9, limit: 10 } as any;
    const expected = { id: 4, date: '2026-10-02', index: 1, page: 1 };
    entriesService.getRandomEntry.mockResolvedValue(expected);

    await expect(controller.getRandomEntry(mockUser as any, query)).resolves.toBe(expected);
    expect(entriesService.getRandomEntry).toHaveBeenCalledWith(1, query);
  });

  it('delegates getComfortReads to entriesService', async () => {
    const query = { excludeId: 9 };
    const expected = { entries: [] };
    entriesService.getComfortReads.mockResolvedValue(expected);

    await expect(controller.getComfortReads(mockUser as any, query)).resolves.toBe(expected);
    expect(entriesService.getComfortReads).toHaveBeenCalledWith(1, query);
  });

  it('delegates readEntry to entriesService', async () => {
    const query = { month: '2026-10', entryId: 9 } as any;
    const expected = { entry: { id: 9 }, previousId: null, nextId: 10, position: 1, total: 2 };
    entriesService.readEntry.mockResolvedValue(expected);

    await expect(controller.readEntry(mockUser as any, query)).resolves.toBe(expected);
    expect(entriesService.readEntry).toHaveBeenCalledWith(1, query);
  });

  it('delegates getFirstEntry to entriesService', async () => {
    const query = { year: 2024, month: 1 } as any;
    const expected = { page: 1 };
    entriesService.getFirstEntry.mockResolvedValue(expected);

    await expect(controller.getFirstEntry(mockUser as any, query)).resolves.toBe(expected);
    expect(entriesService.getFirstEntry).toHaveBeenCalledWith(1, query);
  });

  it('delegates date and permalink lookups to entriesService.getEntryByDate', async () => {
    const byDate = { date: '2024-01-15' } as any;
    const byId = { id: 42, limit: 10 } as any;
    entriesService.getEntryByDate
      .mockResolvedValueOnce({ id: 1, content: 'entry' })
      .mockResolvedValueOnce({ found: true, page: 3, entryId: 42 });

    await expect(controller.getEntryByDate(mockUser as any, byDate)).resolves.toEqual({ id: 1, content: 'entry' });
    await expect(controller.getEntryByDate(mockUser as any, byId)).resolves.toEqual({ found: true, page: 3, entryId: 42 });
    expect(entriesService.getEntryByDate).toHaveBeenNthCalledWith(1, 1, byDate);
    expect(entriesService.getEntryByDate).toHaveBeenNthCalledWith(2, 1, byId);
  });

  it('delegates getHighlights to entriesService', async () => {
    const query = { diaryId: 1 } as any;
    const expected = { randomEntry: null, onThisDay: [] };
    entriesService.getHighlights.mockResolvedValue(expected);

    await expect(controller.getHighlights(mockUser as any, query)).resolves.toBe(expected);
    expect(entriesService.getHighlights).toHaveBeenCalledWith(1, query);
  });
});
