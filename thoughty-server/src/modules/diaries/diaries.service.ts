import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { InjectRepository } from '@nestjs/typeorm';
import { Raw, Repository } from 'typeorm';
import { Diary, DIARY_NAME_UNIQUE_INDEX } from '@/database/entities';
import { getDefaultDiaryColor, normalizeDiaryColor, sanitizeString } from '@/common/utils';
import { CreateDiaryDto, UpdateDiaryDto, type DiaryDeletionChoices, type DiaryDeletionPreviewDto } from './dto';
import { binEntriesOnlyHere, countDiaryEntries, settleEntriesShownElsewhere } from './diary-linked-entries';
import { DiaryEntryTransferService } from './diary-entry-transfer.service';
import { ContentLockedException, isContentUnlocked } from '@/common/content-lock';
import { diaryIsSharedSql } from '@/common/shared-diaries';
import { assertInPublicFeed } from '@/common/entry-audience';
import { CO_WRITER_COUNTS_SQL, returnCoWritersEntries } from '@/modules/shared-diaries';

/** A diary as the API answers it: with how many co-writers it is shared with. */
export type DiaryWithCoWriters = Diary & { coWriterCount: number };

type DiaryGoalFields = Pick<Diary, 'goalType' | 'goalTarget'>;

/** The default template to store, or undefined to keep the current one. */
function defaultTemplateField(dto: CreateDiaryDto | UpdateDiaryDto): Pick<Diary, 'defaultTemplateId'> | undefined {
  return dto.defaultTemplateId === undefined ? undefined : { defaultTemplateId: dto.defaultTemplateId };
}

/** The AI mode to store, or undefined to keep the current one. */
function aiModeField(dto: CreateDiaryDto | UpdateDiaryDto): Pick<Diary, 'aiMode'> | undefined {
  return dto.aiMode === undefined ? undefined : { aiMode: dto.aiMode };
}

/** The validated goal fields to store, or undefined to keep the current goal. */
function goalFields(dto: CreateDiaryDto | UpdateDiaryDto): DiaryGoalFields | undefined {
  if (dto.goalType === undefined) return undefined;
  return dto.goalType === null
    ? { goalType: null, goalTarget: null }
    : { goalType: dto.goalType, goalTarget: dto.goalTarget ?? null };
}

/**
 * Saves a diary, answering 409 `DIARY_NAME_TAKEN` when the writer has another diary of that name. The
 * unique index decides, so two requests racing for one name cannot both win.
 */
async function withUniqueName(save: () => Promise<Diary>): Promise<Diary> {
  try {
    return await save();
  } catch (error: unknown) {
    const { code, constraint } = error as { code?: string; constraint?: string };
    if (code === '23505' && constraint === DIARY_NAME_UNIQUE_INDEX) {
      throw apiError(ConflictException, 'DIARY_NAME_TAKEN');
    }
    throw error;
  }
}

@Injectable()
export class DiariesService {
  constructor(
    @InjectRepository(Diary)
    private readonly diaryRepository: Repository<Diary>,
    private readonly diaryEntryTransferService: DiaryEntryTransferService,
  ) {}

  async findAll(userId: number): Promise<DiaryWithCoWriters[]> {
    const [diaries, counts] = await Promise.all([
      this.diaryRepository.find({
        where: { userId },
        order: { position: 'ASC', createdAt: 'ASC' },
      }),
      this.diaryRepository.query(CO_WRITER_COUNTS_SQL, [userId]) as Promise<{ diary_id: number; count: number }[]>,
    ]);
    const byDiary = new Map(counts.map((row) => [Number(row.diary_id), Number(row.count)]));
    return diaries.map((diary) => Object.assign(diary, { coWriterCount: byDiary.get(diary.id) ?? 0 }));
  }

  /** The diary with how many co-writers accepted an invite to it. */
  private async withCoWriters(diary: Diary): Promise<DiaryWithCoWriters> {
    const [row] = (await this.diaryRepository.query(
      `SELECT COUNT(*)::int AS count FROM diary_members WHERE diary_id = $1 AND role = 'coWriter' AND status = 'active'`,
      [diary.id],
    )) as { count: number }[];
    return Object.assign(diary, { coWriterCount: Number(row?.count ?? 0) });
  }

  async create(userId: number, dto: CreateDiaryDto): Promise<DiaryWithCoWriters> {
    const sanitizedName = sanitizeString(dto.name.trim()).substring(0, 100);
    const sanitizedIcon = sanitizeString(dto.icon || '📓').substring(0, 10);
    const visibility = ['public', 'private'].includes(dto.visibility || '')
      ? dto.visibility
      : 'private';
    const requestedColor = normalizeDiaryColor(dto.color);
    // Out of the public feed, nothing becomes public by default (ADR 0028)
    if (visibility === 'public') await assertInPublicFeed(this.diaryRepository, userId);

    // Set position to the end
    const count = await this.diaryRepository.count({ where: { userId } });
    const created = await withUniqueName(() =>
      this.diaryRepository.save({
        userId,
        name: sanitizedName,
        icon: sanitizedIcon,
        color: requestedColor ?? getDefaultDiaryColor(count),
        visibility,
        isDefault: false,
        position: count,
        ...(goalFields(dto) ?? { goalType: null, goalTarget: null }),
        ...(defaultTemplateField(dto) ?? { defaultTemplateId: null }),
        ...(aiModeField(dto) ?? { aiMode: 'on' }),
      }),
    );
    return Object.assign(created, { coWriterCount: 0 });
  }

  /** The writer's diary of that name, ignoring case and surrounding spaces as the unique index does. */
  async findByName(userId: number, name: string): Promise<Diary | null> {
    return this.diaryRepository.findOne({
      where: { userId, name: Raw((column) => `LOWER(BTRIM(${column})) = LOWER(BTRIM(:name))`, { name }) },
    });
  }

  async update(userId: number, id: number, dto: UpdateDiaryDto): Promise<DiaryWithCoWriters> {
    const diary = await this.diaryRepository.findOne({
      where: { id, userId },
    });

    if (!diary) {
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }

    const sanitizedName = sanitizeString(dto.name.trim()).substring(0, 100);
    const sanitizedIcon = sanitizeString(dto.icon || '📓').substring(0, 10);
    const visibility = ['public', 'private'].includes(dto.visibility || '')
      ? dto.visibility
      : diary.visibility;
    const requestedColor = normalizeDiaryColor(dto.color);
    if (diary.isLocked && visibility === 'public') {
      throw apiError(ConflictException, 'CONTENT_LOCKED_PRIVATE');
    }
    if (visibility === 'public' && diary.visibility !== 'public') {
      await assertInPublicFeed(this.diaryRepository, userId);
    }

    diary.name = sanitizedName;
    diary.icon = sanitizedIcon;
    diary.color = dto.color === undefined ? diary.color : requestedColor ?? diary.color;
    diary.visibility = visibility as 'public' | 'private';
    Object.assign(diary, goalFields(dto), defaultTemplateField(dto), aiModeField(dto));

    return this.withCoWriters(await withUniqueName(() => this.diaryRepository.save(diary)));
  }

  /** How many of the writer's entries deleting the diary touches, for the question it asks first (ADR 0027). */
  async deletionPreview(userId: number, id: number): Promise<DiaryDeletionPreviewDto> {
    await this.findOwnDiary(userId, id);
    return countDiaryEntries(this.diaryRepository.manager, id, userId);
  }

  /**
   * Deletes the diary. The writer's entries only in it move to their default diary or go to the recycle bin, as
   * `onlyHere` says; those also in other diaries stay in them or go to the recycle bin, as `alsoElsewhere` says. Each
   * answer is required while there are entries of its kind (ADR 0027).
   */
  async delete(userId: number, id: number, choices: DiaryDeletionChoices = {}): Promise<{ success: boolean }> {
    const diary = await this.findOwnDiary(userId, id);

    if (diary.isDefault) {
      throw apiError(BadRequestException, 'DIARY_DEFAULT_NOT_DELETABLE');
    }
    // Its entries would move to the default diary, out of the lock
    if (diary.isLocked && !isContentUnlocked(userId)) {
      throw apiError(ContentLockedException, 'CONTENT_LOCKED');
    }

    // Get default diary to move entries to
    const defaultDiary = await this.diaryRepository.findOne({
      where: { userId, isDefault: true },
    });

    await this.diaryRepository.manager.transaction(async (manager) => {
      const counts = await countDiaryEntries(manager, id, userId);
      if ((counts.onlyHere > 0 && !choices.onlyHere) || (counts.alsoElsewhere > 0 && !choices.alsoElsewhere)) {
        throw apiError(ConflictException, 'DIARY_DELETE_CHOICE_REQUIRED');
      }
      // Each co-writer's entries go to their own default diary (ADR 0026)
      await returnCoWritersEntries(manager, id);
      if (counts.onlyHere > 0 && choices.onlyHere === 'bin') {
        await binEntriesOnlyHere(manager, id, userId);
      }
      if (defaultDiary && choices.alsoElsewhere && counts.alsoElsewhere > 0) {
        await settleEntriesShownElsewhere(manager, id, userId, defaultDiary.id, choices.alsoElsewhere);
      }
    });
    if (defaultDiary) {
      await this.diaryEntryTransferService.moveEntriesToDiary(userId, id, defaultDiary.id);
    }

    await this.diaryRepository.delete({ id, userId });

    return { success: true };
  }

  private async findOwnDiary(userId: number, id: number): Promise<Diary> {
    const diary = await this.diaryRepository.findOne({ where: { id, userId } });
    if (!diary) {
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }
    return diary;
  }

  async setDefault(userId: number, id: number): Promise<DiaryWithCoWriters> {
    const diary = await this.diaryRepository.findOne({
      where: { id, userId },
    });

    if (!diary) {
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }
    // New entries go to the default diary by themselves: a shared one would show them to its members
    if (await this.isShared(id)) {
      throw apiError(ConflictException, 'SHARED_DIARY_LOCKED_OUT');
    }

    const updated = await this.diaryRepository.manager.transaction(async (manager) => {
      // Unset all other defaults and set the new default atomically
      await manager.update(Diary, { userId }, { isDefault: false });
      diary.isDefault = true;
      return manager.save(Diary, diary);
    });
    return this.withCoWriters(updated);
  }

  /** Whether the diary has a co-writer or a pending invite. */
  async isShared(diaryId: number): Promise<boolean> {
    const [row] = (await this.diaryRepository.query(`SELECT ${diaryIsSharedSql('$1')} AS shared`, [diaryId])) as {
      shared: boolean;
    }[];
    return row?.shared === true;
  }

  async reorder(
    userId: number,
    orderedIds: number[],
  ): Promise<{ success: boolean }> {
    // Verify all diary IDs belong to the user
    const diaries = await this.diaryRepository.find({ where: { userId } });
    const userDiaryIds = new Set(diaries.map((d) => d.id));

    for (const id of orderedIds) {
      if (!userDiaryIds.has(id)) {
        throw apiError(BadRequestException, 'DIARY_NOT_FOUND', `Diary ${id} not found`);
      }
    }

    // Update positions
    const updates = orderedIds.map((id, index) =>
      this.diaryRepository.update({ id, userId }, { position: index }),
    );
    await Promise.all(updates);

    return { success: true };
  }
}
