import { Test, TestingModule } from '@nestjs/testing';
import { EntriesController } from './entries.controller';
import { EntriesService } from './entries.service';

describe('EntriesController', () => {
  let controller: EntriesController;
  let entriesService: any;

  const mockUser = { userId: 1, email: 'test@example.com' };

  beforeEach(async () => {
    entriesService = {
      getEntries: jest.fn(),
      getDates: jest.fn(),
      getCalendarMonth: jest.fn(),
      getOpenTasks: jest.fn(),
      getRandomEntry: jest.fn(),
      getComfortReads: jest.fn(),
      readEntry: jest.fn(),
      getFirstEntry: jest.fn(),
      getEntryByDate: jest.fn(),
      getBacklinks: jest.fn(),
      getHighlights: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateVisibility: jest.fn(),
      setTask: jest.fn(),
      deleteAll: jest.fn(),
      delete: jest.fn(),
      bulkOperation: jest.fn(),
      toggleFavorite: jest.fn(),
      toggleArchived: jest.fn(),
      togglePinned: jest.fn(),
      unseal: jest.fn(),
      getRevisions: jest.fn(),
      getTagUsage: jest.fn(),
      deleteTag: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EntriesController],
      providers: [
        { provide: EntriesService, useValue: entriesService },
      ],
    }).compile();

    controller = module.get<EntriesController>(EntriesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getEntries', () => {
    it('delegates to entriesService.getEntries', async () => {
      const query = { page: 1, limit: 10 } as any;
      const expected = { entries: [], total: 0 };
      entriesService.getEntries!.mockResolvedValue(expected as any);

      const result = await controller.getEntries(mockUser as any, query);
      expect(entriesService.getEntries).toHaveBeenCalledWith(1, query);
      expect(result).toBe(expected);
    });
  });

  describe('getDates', () => {
    it('delegates to entriesService.getDates', async () => {
      const expected = { dates: ['2024-01-15'] };
      entriesService.getDates!.mockResolvedValue(expected);

      const result = await controller.getDates(mockUser as any);
      expect(entriesService.getDates).toHaveBeenCalledWith(1);
      expect(result).toBe(expected);
    });
  });

  describe('getCalendarMonth', () => {
    it("delegates to entriesService.getCalendarMonth with the writer's id", async () => {
      const query = { month: '2026-10', diaryId: 2 } as any;
      const expected = { month: '2026-10', entries: [] };
      entriesService.getCalendarMonth.mockResolvedValue(expected);

      const result = await controller.getCalendarMonth(mockUser as any, query);
      expect(entriesService.getCalendarMonth).toHaveBeenCalledWith(1, query);
      expect(result).toBe(expected);
    });
  });

  describe('getOpenTasks', () => {
    it("delegates to entriesService.getOpenTasks with the writer's id", async () => {
      const query = { diaryId: 2, page: 1, limit: 50 };
      const expected = { tasks: [], total: 0, page: 1, totalPages: 0 };
      entriesService.getOpenTasks!.mockResolvedValue(expected);

      await expect(controller.getOpenTasks(mockUser as any, query)).resolves.toBe(expected);
      expect(entriesService.getOpenTasks).toHaveBeenCalledWith(1, query);
    });
  });

  describe('getRandomEntry', () => {
    it("delegates to entriesService.getRandomEntry with the writer's id", async () => {
      const query = { personId: 5, excludeId: 9, limit: 10 } as any;
      const expected = { id: 4, date: '2026-10-02', index: 1, page: 1 };
      entriesService.getRandomEntry!.mockResolvedValue(expected);

      const result = await controller.getRandomEntry(mockUser as any, query);
      expect(entriesService.getRandomEntry).toHaveBeenCalledWith(1, query);
      expect(result).toBe(expected);
    });
  });

  describe('getComfortReads', () => {
    it("delegates to entriesService.getComfortReads with the writer's id", async () => {
      const query = { excludeId: 9 };
      const expected = { entries: [] };
      entriesService.getComfortReads!.mockResolvedValue(expected);

      const result = await controller.getComfortReads(mockUser as any, query);
      expect(entriesService.getComfortReads).toHaveBeenCalledWith(1, query);
      expect(result).toBe(expected);
    });
  });

  describe('readEntry', () => {
    it("delegates to entriesService.readEntry with the writer's id", async () => {
      const query = { month: '2026-10', entryId: 9 } as any;
      const expected = { entry: { id: 9 }, previousId: null, nextId: 10, position: 1, total: 2 };
      entriesService.readEntry!.mockResolvedValue(expected);

      const result = await controller.readEntry(mockUser as any, query);
      expect(entriesService.readEntry).toHaveBeenCalledWith(1, query);
      expect(result).toBe(expected);
    });
  });

  describe('getFirstEntry', () => {
    it('delegates to entriesService.getFirstEntry', async () => {
      const query = { year: 2024, month: 1 } as any;
      const expected = { page: 1 };
      entriesService.getFirstEntry!.mockResolvedValue(expected);

      const result = await controller.getFirstEntry(mockUser as any, query);
      expect(entriesService.getFirstEntry).toHaveBeenCalledWith(1, query);
      expect(result).toBe(expected);
    });
  });

  describe('getEntryByDate', () => {
    it('delegates to entriesService.getEntryByDate', async () => {
      const query = { date: '2024-01-15' } as any;
      const expected = { id: 1, content: 'entry' };
      entriesService.getEntryByDate!.mockResolvedValue(expected);

      const result = await controller.getEntryByDate(mockUser as any, query);
      expect(entriesService.getEntryByDate).toHaveBeenCalledWith(1, query);
      expect(result).toBe(expected);
    });

    it('delegates permalink lookups by entry id to entriesService.getEntryByDate', async () => {
      const query = { id: 42, limit: 10 } as any;
      const expected = { found: true, page: 3, entryId: 42 };
      entriesService.getEntryByDate!.mockResolvedValue(expected);

      const result = await controller.getEntryByDate(mockUser as any, query);
      expect(entriesService.getEntryByDate).toHaveBeenCalledWith(1, query);
      expect(result).toBe(expected);
    });
  });

  describe('getHighlights', () => {
    it('delegates to entriesService.getHighlights', async () => {
      const query = { diaryId: 1 } as any;
      const expected = { randomEntry: null, onThisDay: [] };
      entriesService.getHighlights!.mockResolvedValue(expected);

      const result = await controller.getHighlights(mockUser as any, query);
      expect(entriesService.getHighlights).toHaveBeenCalledWith(1, query);
      expect(result).toBe(expected);
    });
  });

  describe('getBacklinks', () => {
    it('delegates to entriesService.getBacklinks', async () => {
      const expected = { backlinks: [{ id: 2, content: 'links back' }] };
      entriesService.getBacklinks!.mockResolvedValue(expected);

      const result = await controller.getBacklinks(mockUser as any, 7);

      expect(entriesService.getBacklinks).toHaveBeenCalledWith(1, 7);
      expect(result).toBe(expected);
    });
  });

  describe('create', () => {
    it('delegates to entriesService.create', async () => {
      const dto = { text: 'New entry', tags: ['tag1'] } as any;
      const expected = { success: true };
      entriesService.create!.mockResolvedValue(expected);

      const result = await controller.create(mockUser as any, dto);
      expect(entriesService.create).toHaveBeenCalledWith(1, dto);
      expect(result).toBe(expected);
    });
  });

  describe('update', () => {
    it('delegates to entriesService.update', async () => {
      const dto = { text: 'Updated', tags: [], date: '2024-01-15' } as any;
      const expected = { success: true };
      entriesService.update!.mockResolvedValue(expected);

      const result = await controller.update(mockUser as any, 5, dto);
      expect(entriesService.update).toHaveBeenCalledWith(1, 5, dto);
      expect(result).toBe(expected);
    });
  });

  describe('updateVisibility', () => {
    it('delegates to entriesService.updateVisibility', async () => {
      const dto = { visibility: 'public' as const };
      const expected = { success: true };
      entriesService.updateVisibility!.mockResolvedValue(expected);

      const result = await controller.updateVisibility(mockUser as any, 5, dto);
      expect(entriesService.updateVisibility).toHaveBeenCalledWith(1, 5, 'public', undefined);
      expect(result).toBe(expected);
    });
  });

  describe('setTask', () => {
    it('delegates the line and state to entriesService.setTask', async () => {
      const dto = { line: 3, checked: true };
      const expected = { success: true, entry: { id: 5 } };
      entriesService.setTask!.mockResolvedValue(expected);

      const result = await controller.setTask(mockUser as any, 5, dto);
      expect(entriesService.setTask).toHaveBeenCalledWith(1, 5, dto);
      expect(result).toBe(expected);
    });
  });

  describe('deleteAll', () => {
    it('delegates to entriesService.deleteAll with diaryId', async () => {
      const query = { diaryId: 2 } as any;
      const expected = { success: true, deletedCount: 10 };
      entriesService.deleteAll!.mockResolvedValue(expected);

      const result = await controller.deleteAll(mockUser as any, query);
      expect(entriesService.deleteAll).toHaveBeenCalledWith(1, 2);
      expect(result).toBe(expected);
    });
  });

  describe('delete', () => {
    it('delegates to entriesService.delete', async () => {
      const expected = { success: true };
      entriesService.delete!.mockResolvedValue(expected);

      const result = await controller.delete(mockUser as any, 7);
      expect(entriesService.delete).toHaveBeenCalledWith(1, 7);
      expect(result).toBe(expected);
    });
  });

  describe('bulkOperation', () => {
    it('delegates to entriesService.bulkOperation', async () => {
      const dto = { ids: [1, 2, 3], action: 'delete' as const };
      const expected = { success: true, affectedCount: 3 };
      entriesService.bulkOperation!.mockResolvedValue(expected);

      const result = await controller.bulkOperation(mockUser as any, dto as any);
      expect(entriesService.bulkOperation).toHaveBeenCalledWith(1, dto);
      expect(result).toBe(expected);
    });

    it('delegates bulk visibility operation', async () => {
      const dto = { ids: [1], action: 'visibility' as const, visibility: 'public' as const };
      const expected = { success: true, affectedCount: 1 };
      entriesService.bulkOperation!.mockResolvedValue(expected);

      const result = await controller.bulkOperation(mockUser as any, dto as any);
      expect(entriesService.bulkOperation).toHaveBeenCalledWith(1, dto);
      expect(result).toBe(expected);
    });

    it('delegates bulk move operation', async () => {
      const dto = { ids: [1, 2], action: 'move' as const, diaryId: 5 };
      const expected = { success: true, affectedCount: 2 };
      entriesService.bulkOperation!.mockResolvedValue(expected);

      const result = await controller.bulkOperation(mockUser as any, dto as any);
      expect(entriesService.bulkOperation).toHaveBeenCalledWith(1, dto);
      expect(result).toBe(expected);
    });
  });

  describe('toggleFavorite', () => {
    it('delegates to entriesService.toggleFavorite', async () => {
      const dto = { isFavorite: true };
      const expected = { success: true, entry: { id: 1, isFavorite: true } };
      entriesService.toggleFavorite!.mockResolvedValue(expected);

      const result = await controller.toggleFavorite(mockUser as any, 1, dto as any);
      expect(entriesService.toggleFavorite).toHaveBeenCalledWith(1, 1, true);
      expect(result).toBe(expected);
    });

    it('delegates unfavorite to entriesService.toggleFavorite', async () => {
      const dto = { isFavorite: false };
      const expected = { success: true, entry: { id: 1, isFavorite: false } };
      entriesService.toggleFavorite!.mockResolvedValue(expected);

      const result = await controller.toggleFavorite(mockUser as any, 1, dto as any);
      expect(entriesService.toggleFavorite).toHaveBeenCalledWith(1, 1, false);
      expect(result).toBe(expected);
    });
  });

  describe('toggleArchived', () => {
    it('delegates to entriesService.toggleArchived', async () => {
      const dto = { isArchived: true };
      const expected = { success: true, entry: { id: 1, isArchived: true } };
      entriesService.toggleArchived!.mockResolvedValue(expected);

      const result = await controller.toggleArchived(mockUser as any, 1, dto as any);
      expect(entriesService.toggleArchived).toHaveBeenCalledWith(1, 1, true);
      expect(result).toBe(expected);
    });

    it('delegates unarchive to entriesService.toggleArchived', async () => {
      const dto = { isArchived: false };
      const expected = { success: true, entry: { id: 1, isArchived: false } };
      entriesService.toggleArchived!.mockResolvedValue(expected);

      const result = await controller.toggleArchived(mockUser as any, 1, dto as any);
      expect(entriesService.toggleArchived).toHaveBeenCalledWith(1, 1, false);
      expect(result).toBe(expected);
    });
  });

  describe('unseal', () => {
    it('opens the current user’s sealed entry through entriesService.unseal', async () => {
      const expected = { success: true, entry: { id: 1, sealed_until: null } };
      entriesService.unseal!.mockResolvedValue(expected);

      await expect(controller.unseal(mockUser as any, 1)).resolves.toBe(expected);
      expect(entriesService.unseal).toHaveBeenCalledWith(1, 1);
    });
  });

  describe('togglePinned', () => {
    it('delegates to entriesService.togglePinned', async () => {
      const dto = { isPinned: true };
      const expected = { success: true, entry: { id: 1, isPinned: true } };
      entriesService.togglePinned!.mockResolvedValue(expected);

      const result = await controller.togglePinned(mockUser as any, 1, dto as any);
      expect(entriesService.togglePinned).toHaveBeenCalledWith(1, 1, true);
      expect(result).toBe(expected);
    });
  });

  describe('getHistory', () => {
    it('lists the revisions from entriesService.getRevisions without their owner', async () => {
      const createdAt = new Date('2026-10-20T08:00:00Z');
      entriesService.getRevisions!.mockResolvedValue([
        {
          id: 1, entryId: 1, userId: 1, content: 'Old content', tags: ['walk'], date: '2026-10-20', timeOfDay: '07:30',
          title: 'Walk', mood: 4, feelings: ['calm'], format: 'markdown', visibility: 'private', createdAt,
          editor: { id: 2, username: 'maya', avatarUrl: '/avatars/maya.png', deletedAt: null },
        },
        // Columns stored before titles, moods and feelings existed, by a writer whose account is gone
        {
          id: 2, entryId: 1, userId: 1, content: 'First', tags: null, date: '2026-10-20', timeOfDay: undefined,
          title: undefined, mood: undefined, feelings: undefined, format: 'plain', visibility: 'public', createdAt,
          editor: { id: 3, username: 'gone', avatarUrl: null, deletedAt: new Date() },
        },
      ]);


      const result = await controller.getHistory(mockUser as any, 1);
      expect(entriesService.getRevisions).toHaveBeenCalledWith(1, 1);
      expect(result).toEqual([
        {
          id: 1, entryId: 1, content: 'Old content', tags: ['walk'], date: '2026-10-20', timeOfDay: '07:30',
          title: 'Walk', mood: 4, feelings: ['calm'], format: 'markdown', visibility: 'private', createdAt,
          editedBy: { id: 2, username: 'maya', avatarUrl: '/avatars/maya.png' },
        },
        {
          id: 2, entryId: 1, content: 'First', tags: [], date: '2026-10-20', timeOfDay: null,
          title: null, mood: null, feelings: [], format: 'plain', visibility: 'public', createdAt,
          editedBy: null,
        },
      ]);
    });
  });

  describe('tags', () => {
    it('lists tag usage for the current user', async () => {
      const expected = { tags: [{ tag: 'focus', count: 2 }] };
      entriesService.getTagUsage.mockResolvedValue(expected);

      await expect(controller.getTagUsage(mockUser as any)).resolves.toBe(expected);
      expect(entriesService.getTagUsage).toHaveBeenCalledWith(1);
    });

    it('deletes a tag for the current user', async () => {
      const expected = { success: true, affectedCount: 2 };
      entriesService.deleteTag.mockResolvedValue(expected);

      await expect(controller.deleteTag(mockUser as any, { tag: 'focus' })).resolves.toBe(expected);
      expect(entriesService.deleteTag).toHaveBeenCalledWith(1, 'focus');
    });
  });
});
