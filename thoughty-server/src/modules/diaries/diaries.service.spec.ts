import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { DiariesService } from './diaries.service';
import { Diary, DIARY_NAME_UNIQUE_INDEX } from '@/database/entities';
import { DiaryEntryTransferService } from './diary-entry-transfer.service';

describe('DiariesService', () => {
  let service: DiariesService;
  let diaryRepository: any;
  let diaryEntryTransferService: { moveEntriesToDiary: jest.Mock };

  const mockDiary = {
    id: 1,
    userId: 1,
    name: 'Test Diary',
    icon: '📓',
    color: '#E76F51',
    visibility: 'private',
    isDefault: false,
    createdAt: new Date(),
  };

  const mockDefaultDiary = {
    id: 2,
    userId: 1,
    name: 'Default Diary',
    icon: '💭',
    color: '#2A9D8F',
    visibility: 'private',
    isDefault: true,
    createdAt: new Date(),
  };

  /** What PostgreSQL reports when the writer already has a diary of that name. */
  const nameTaken = { code: '23505', constraint: DIARY_NAME_UNIQUE_INDEX };

  beforeEach(async () => {
    diaryRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
      update: jest.fn(),
      count: jest.fn().mockResolvedValue(0),
      query: jest.fn().mockResolvedValue([]),
      manager: {
        transaction: jest.fn(async (work: (manager: unknown) => unknown) =>
          work({
            query: jest.fn().mockResolvedValue([]),
            update: (_entity: unknown, criteria: unknown, partial: unknown) => diaryRepository.update(criteria, partial),
            save: (_entity: unknown, value: unknown) => diaryRepository.save(value),
          }),
        ),
      },
    };

    diaryEntryTransferService = {
      moveEntriesToDiary: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DiariesService,
        { provide: getRepositoryToken(Diary), useValue: diaryRepository },
        { provide: DiaryEntryTransferService, useValue: diaryEntryTransferService },
      ],
    }).compile();

    service = module.get<DiariesService>(DiariesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return all diaries for user', async () => {
      diaryRepository.find.mockResolvedValue([mockDiary, mockDefaultDiary]);

      const result = await service.findAll(1);

      expect(result).toHaveLength(2);
      expect(diaryRepository.find).toHaveBeenCalledWith({
        where: { userId: 1 },
        order: { position: 'ASC', createdAt: 'ASC' },
      });
    });

    it('should return empty array if no diaries', async () => {
      diaryRepository.find.mockResolvedValue([]);

      const result = await service.findAll(1);

      expect(result).toHaveLength(0);
    });
  });

  describe('create', () => {
    it('should create a new diary', async () => {
      diaryRepository.save.mockResolvedValue(mockDiary);

      const result = await service.create(1, {
        name: 'Test Diary',
        icon: '📓',
        color: '#112233',
        visibility: 'private',
      });

      expect(result).toEqual(mockDiary);
      expect(diaryRepository.save).toHaveBeenCalledWith({
        userId: 1,
        name: 'Test Diary',
        icon: '📓',
        color: '#112233',
        visibility: 'private',
        isDefault: false,
        position: 0,
        goalType: null,
        goalTarget: null,
        defaultTemplateId: null,
        aiMode: 'on',
      });
    });

    it('creates a diary with AI off', async () => {
      diaryRepository.save.mockResolvedValue(mockDiary);

      await service.create(1, { name: 'Health', aiMode: 'off' });

      expect(diaryRepository.save).toHaveBeenCalledWith(expect.objectContaining({ aiMode: 'off' }));
    });

    it('creates a diary with a default template', async () => {
      diaryRepository.save.mockResolvedValue(mockDiary);

      await service.create(1, { name: 'Gratitude', defaultTemplateId: 'builtin-gratitude' });

      expect(diaryRepository.save).toHaveBeenCalledWith(expect.objectContaining({ defaultTemplateId: 'builtin-gratitude' }));
    });

    it('creates a diary with a writing goal', async () => {
      diaryRepository.save.mockResolvedValue(mockDiary);

      await service.create(1, { name: 'Work', goalType: 'entries_per_week', goalTarget: 3 });

      expect(diaryRepository.save).toHaveBeenCalledWith(expect.objectContaining({ goalType: 'entries_per_week', goalTarget: 3 }));
    });

    it('should use default icon if not provided', async () => {
      diaryRepository.save.mockResolvedValue(mockDiary);

      await service.create(1, {
        name: 'Test Diary',
      });

      expect(diaryRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          icon: '📓',
        }),
      );
    });

    it('should assign a default color if not provided', async () => {
      diaryRepository.save.mockResolvedValue(mockDiary);

      await service.create(1, {
        name: 'Test Diary',
      });

      expect(diaryRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          color: '#E76F51',
        }),
      );
    });

    it('should use default visibility if invalid value provided', async () => {
      diaryRepository.save.mockResolvedValue(mockDiary);

      await service.create(1, {
        name: 'Test Diary',
        visibility: 'invalid' as any,
      });

      expect(diaryRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          visibility: 'private',
        }),
      );
    });

    it('should throw ConflictException for duplicate name', async () => {
      diaryRepository.save.mockRejectedValue(nameTaken);

      await expectApiError(service.create(1, {
          name: 'Duplicate Diary',
        }), ConflictException, 'DIARY_NAME_TAKEN');
    });

    it('passes on a unique violation of another constraint', async () => {
      const other = { code: '23505', constraint: 'diaries_pkey' };
      diaryRepository.save.mockRejectedValue(other);

      await expect(service.create(1, { name: 'Travel' })).rejects.toBe(other);
    });

    it('should rethrow other errors', async () => {
      const error = new Error('Database error');
      diaryRepository.save.mockRejectedValue(error);

      await expect(
        service.create(1, {
          name: 'Test Diary',
        }),
      ).rejects.toThrow('Database error');
    });

    it('should sanitize and truncate name', async () => {
      diaryRepository.save.mockResolvedValue(mockDiary);

      await service.create(1, {
        name: '  Test Diary  ',
      });

      expect(diaryRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Test Diary',
        }),
      );
    });
  });

  describe('update', () => {
    it('should update existing diary', async () => {
      diaryRepository.findOne.mockResolvedValue(mockDiary);
      diaryRepository.save.mockResolvedValue({ ...mockDiary, name: 'Updated Diary' });

      const result = await service.update(1, 1, {
        name: 'Updated Diary',
        icon: '📓',
        color: '#445566',
        visibility: 'public',
      });

      expect(result.name).toBe('Updated Diary');
      expect(diaryRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          color: '#445566',
        }),
      );
    });

    it('refuses a public default to a writer out of the public feed, and keeps one already public', async () => {
      diaryRepository.query.mockImplementation(async (sql: string) => (sql.includes('public_feed = false') ? [{}] : []));
      diaryRepository.findOne.mockResolvedValue({ ...mockDiary, visibility: 'private' });
      const refused = expect.objectContaining({ response: expect.objectContaining({ code: 'PUBLIC_FEED_OFF' }) });

      await expect(service.update(1, 1, { name: 'Diary', visibility: 'public' })).rejects.toEqual(refused);
      await expect(service.create(1, { name: 'Open', visibility: 'public' })).rejects.toEqual(refused);
      expect(diaryRepository.save).not.toHaveBeenCalled();

      diaryRepository.findOne.mockResolvedValue({ ...mockDiary, visibility: 'public' });
      diaryRepository.save.mockImplementation(async (saved: unknown) => saved);
      await expect(service.update(1, 1, { name: 'Renamed', visibility: 'public' })).resolves.toMatchObject({ name: 'Renamed' });
    });

    it('sets, keeps and clears the writing goal', async () => {
      const diary = { ...mockDiary, goalType: null, goalTarget: null };
      diaryRepository.findOne.mockResolvedValue(diary);
      diaryRepository.save.mockImplementation(async (saved: unknown) => saved);

      await service.update(1, 1, { name: 'Diary', goalType: 'words_per_day', goalTarget: 500 });
      expect(diaryRepository.save).toHaveBeenLastCalledWith(expect.objectContaining({ goalType: 'words_per_day', goalTarget: 500 }));

      await service.update(1, 1, { name: 'Renamed' });
      expect(diaryRepository.save).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Renamed', goalType: 'words_per_day', goalTarget: 500 }));

      await service.update(1, 1, { name: 'Renamed', goalType: null });
      expect(diaryRepository.save).toHaveBeenLastCalledWith(expect.objectContaining({ goalType: null, goalTarget: null }));
    });

    it('turns AI off and on, and keeps the mode when the update leaves it out', async () => {
      const diary = { ...mockDiary, aiMode: 'on' };
      diaryRepository.findOne.mockResolvedValue(diary);
      diaryRepository.save.mockImplementation(async (saved: unknown) => saved);

      await service.update(1, 1, { name: 'Diary', aiMode: 'off' });
      expect(diaryRepository.save).toHaveBeenLastCalledWith(expect.objectContaining({ aiMode: 'off' }));

      await service.update(1, 1, { name: 'Renamed' });
      expect(diaryRepository.save).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Renamed', aiMode: 'off' }));

      await service.update(1, 1, { name: 'Renamed', aiMode: 'on' });
      expect(diaryRepository.save).toHaveBeenLastCalledWith(expect.objectContaining({ aiMode: 'on' }));
    });

    it('sets, keeps and clears the default template', async () => {
      const diary = { ...mockDiary, defaultTemplateId: null };
      diaryRepository.findOne.mockResolvedValue(diary);
      diaryRepository.save.mockImplementation(async (saved: unknown) => saved);

      await service.update(1, 1, { name: 'Diary', defaultTemplateId: 'custom-1767225600000' });
      expect(diaryRepository.save).toHaveBeenLastCalledWith(expect.objectContaining({ defaultTemplateId: 'custom-1767225600000' }));

      await service.update(1, 1, { name: 'Renamed' });
      expect(diaryRepository.save).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Renamed', defaultTemplateId: 'custom-1767225600000' }));

      await service.update(1, 1, { name: 'Renamed', defaultTemplateId: null });
      expect(diaryRepository.save).toHaveBeenLastCalledWith(expect.objectContaining({ defaultTemplateId: null }));
    });

    it('should throw NotFoundException for non-existent diary', async () => {
      diaryRepository.findOne.mockResolvedValue(null);

      await expect(
        service.update(1, 999, {
          name: 'Updated Diary',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should keep existing visibility if invalid value provided', async () => {
      const diaryWithPublicVisibility = { ...mockDiary, visibility: 'public' as const };
      diaryRepository.findOne.mockResolvedValue(diaryWithPublicVisibility);
      diaryRepository.save.mockResolvedValue(diaryWithPublicVisibility);

      await service.update(1, 1, {
        name: 'Updated Diary',
        visibility: 'invalid' as any,
      });

      // Should keep the existing visibility ('public') when invalid value is provided
      expect(diaryRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          visibility: 'public',
        }),
      );
    });

    it('should throw ConflictException for duplicate name', async () => {
      diaryRepository.findOne.mockResolvedValue(mockDiary);
      diaryRepository.save.mockRejectedValue(nameTaken);

      await expectApiError(service.update(1, 1, { name: 'Duplicate Diary' }), ConflictException, 'DIARY_NAME_TAKEN');
    });

    it('should rethrow other errors', async () => {
      const error = new Error('Database error');
      diaryRepository.findOne.mockResolvedValue(mockDiary);
      diaryRepository.save.mockRejectedValue(error);

      await expect(
        service.update(1, 1, {
          name: 'Test Diary',
        }),
      ).rejects.toThrow('Database error');
    });
  });

  describe('findByName', () => {
    it('looks the name up ignoring case and surrounding spaces', async () => {
      diaryRepository.findOne.mockResolvedValue(mockDiary);

      await expect(service.findByName(1, ' test diary ')).resolves.toBe(mockDiary);
      const { where } = diaryRepository.findOne.mock.calls[0][0];
      expect(where.userId).toBe(1);
      expect(where.name.getSql('"name"')).toBe('LOWER(BTRIM("name")) = LOWER(BTRIM(:name))');
      expect(where.name.objectLiteralParameters).toEqual({ name: ' test diary ' });
    });
  });

  describe('delete', () => {
    it('should delete non-default diary', async () => {
      diaryRepository.findOne
        .mockResolvedValueOnce(mockDiary) // First call - find diary to delete
        .mockResolvedValueOnce(mockDefaultDiary); // Second call - find default diary
      diaryRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.delete(1, 1);

      expect(result.success).toBe(true);
      expect(diaryEntryTransferService.moveEntriesToDiary).toHaveBeenCalledWith(1, 1, mockDefaultDiary.id);
    });

    it('should throw NotFoundException for non-existent diary', async () => {
      diaryRepository.findOne.mockResolvedValue(null);

      await expect(service.delete(1, 999)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when deleting default diary', async () => {
      diaryRepository.findOne.mockResolvedValue(mockDefaultDiary);

      await expectApiError(service.delete(1, 2), BadRequestException, 'DIARY_DEFAULT_NOT_DELETABLE');
    });

    it('should handle case when no default diary exists', async () => {
      diaryRepository.findOne
        .mockResolvedValueOnce(mockDiary)
        .mockResolvedValueOnce(null); // No default diary
      diaryRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.delete(1, 1);

      expect(result.success).toBe(true);
      expect(diaryEntryTransferService.moveEntriesToDiary).not.toHaveBeenCalled();
    });
  });

  describe('setDefault', () => {
    it('should set diary as default', async () => {
      diaryRepository.findOne.mockResolvedValue(mockDiary);
      diaryRepository.update.mockResolvedValue({ affected: 2 });
      diaryRepository.save.mockResolvedValue({ ...mockDiary, isDefault: true });

      const result = await service.setDefault(1, 1);

      expect(result.isDefault).toBe(true);
      expect(diaryRepository.update).toHaveBeenCalledWith({ userId: 1 }, { isDefault: false });
    });

    it('should throw NotFoundException for non-existent diary', async () => {
      diaryRepository.findOne.mockResolvedValue(null);

      await expect(service.setDefault(1, 999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('reorder', () => {
    it('should reorder diaries successfully', async () => {
      diaryRepository.find.mockResolvedValue([
        { id: 1, userId: 1 },
        { id: 2, userId: 1 },
        { id: 3, userId: 1 },
      ]);
      diaryRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.reorder(1, [3, 1, 2]);

      expect(result).toEqual({ success: true });
      expect(diaryRepository.update).toHaveBeenCalledTimes(3);
      expect(diaryRepository.update).toHaveBeenCalledWith({ id: 3, userId: 1 }, { position: 0 });
      expect(diaryRepository.update).toHaveBeenCalledWith({ id: 1, userId: 1 }, { position: 1 });
      expect(diaryRepository.update).toHaveBeenCalledWith({ id: 2, userId: 1 }, { position: 2 });
    });

    it('should throw BadRequestException if diary does not belong to user', async () => {
      diaryRepository.find.mockResolvedValue([
        { id: 1, userId: 1 },
        { id: 2, userId: 1 },
      ]);

      await expect(service.reorder(1, [1, 2, 999])).rejects.toThrow(BadRequestException);
    });

    it('should handle empty orderedIds', async () => {
      diaryRepository.find.mockResolvedValue([{ id: 1, userId: 1 }]);
      diaryRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.reorder(1, []);

      expect(result).toEqual({ success: true });
      expect(diaryRepository.update).not.toHaveBeenCalled();
    });
  });
});
