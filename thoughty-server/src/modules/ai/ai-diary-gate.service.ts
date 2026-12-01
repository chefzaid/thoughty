import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Diary } from '@/database/entities';
import { apiError } from '@/common/errors';
import { assertDiaryAiAllowed } from '@/common/diary-ai';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';

/**
 * The diary check of an AI request that sends its text rather than an entry (Rephrase, Auto Tag): the request
 * may name the diary the text is written in; a diary with AI off or on the writer's own model refuses it, and one
 * that asks before each AI request refuses it unless the request carries the writer's consent. A request naming
 * none is let through, as it was before the check. A diary shared with the writer answers with its owner's mode,
 * which applies to every member's entries in it (ADR 0026).
 */
@Injectable()
export class AiDiaryGateService {
  constructor(
    @InjectRepository(Diary)
    private readonly diaryRepository: Repository<Diary>,
    private readonly sharedDiaries: SharedDiaryAccessService,
  ) {}

  /**
   * `404 DIARY_NOT_FOUND` for a diary the writer neither owns nor writes in as an active co-writer, `403 DIARY_AI_OFF` for one with AI off, `403
   * DIARY_AI_LOCAL` for one on the writer's own model, and `403 DIARY_AI_CONSENT_REQUIRED` for one that asks each
   * time when `consent` is not true.
   */
  async assertTextAiAllowed(userId: number, diaryId: number | null | undefined, consent?: boolean): Promise<void> {
    if (diaryId == null) {
      return;
    }
    const diary = await this.diaryRepository.findOne({
      where: { id: diaryId },
      select: { id: true, userId: true, aiMode: true },
    });
    if (!diary || (diary.userId !== userId && !(await this.sharedDiaries.canWriteIn(userId, diaryId)))) {
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }
    assertDiaryAiAllowed(diary, consent);
  }
}
