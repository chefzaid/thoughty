import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { canReceiveEmail } from '@/common/utils/placeholder-email.util';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Diary, MemoirAnswer, MemoirPhotoAnswer, MemoirProgram, MemoirSnooze, User } from '@/database/entities';
import { EmailService } from '@/modules/auth/services/email.service';
import { DiariesService } from '@/modules/diaries';
import type {
  MemoirChapterDto,
  MemoirLeftDto,
  MemoirOverviewDto,
  MemoirProgramDto,
  StartMemoirDto,
  UpdateMemoirDto,
} from './dto';
import { countAnswerWords } from './memoir-content';
import {
  findMemoirQuestion,
  isSnoozed,
  MEMOIR_CHAPTERS,
  memoirChaptersFor,
  memoirQuestionsFor,
  nextQueuedQuestion,
  nextUnansweredQuestion,
  normalizeMemoirThemes,
  type MemoirSnoozes,
} from './memoir-questions';
import {
  isValidTimeZone,
  localDateIn,
  memoirSnoozeReturnDay,
  memoirTimeZone,
  nextWeeklyDelivery,
} from './memoir-schedule';
import { isEntryWithheld } from '@/common/content-lock';

const MEMOIR_DIARY_ICON = '📖';
const WORDS_PER_PAGE = 250;

interface AnswerSummary {
  questionId: string;
  entryId: number;
  createdAt: Date;
  content: string;
}

@Injectable()
export class MemoirService {
  constructor(
    @InjectRepository(MemoirProgram)
    private readonly programRepository: Repository<MemoirProgram>,
    @InjectRepository(MemoirAnswer)
    private readonly answerRepository: Repository<MemoirAnswer>,
    @InjectRepository(MemoirSnooze)
    private readonly snoozeRepository: Repository<MemoirSnooze>,
    @InjectRepository(Diary)
    private readonly diaryRepository: Repository<Diary>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly diariesService: DiariesService,
    private readonly emailService: EmailService,
    @InjectRepository(MemoirPhotoAnswer)
    private readonly photoAnswerRepository: Repository<MemoirPhotoAnswer>,
  ) {}

  async getOverview(userId: number): Promise<MemoirOverviewDto> {
    const [program, answers, photoAnswers] = await Promise.all([
      this.programRepository.findOne({ where: { userId } }),
      this.loadAnswers(userId),
      this.loadPhotoAnswers(userId),
    ]);
    const answersById = new Map(answers.map((answer) => [answer.questionId, answer]));
    // Every answer is in the memoir diary, so its words count even when its theme was left out since
    const words = [...answers, ...photoAnswers].reduce((total, answer) => total + countAnswerWords(answer.content), 0);
    const themes = program?.themes ?? [];
    const questions = memoirQuestionsFor(themes);
    const answered = questions.filter((question) => answersById.has(question.id)).length;
    const snoozes = program ? await this.loadSnoozes(program.id) : new Map<string, string>();
    const today = localDateIn(new Date(), memoirTimeZone(program?.timeZone ?? 'UTC'));

    return {
      program: program ? await this.toProgramDto(userId, program) : null,
      chapters: memoirChaptersFor(themes).map((chapter): MemoirChapterDto => ({
        id: chapter.id,
        title: { ...chapter.title },
        questions: chapter.questions.map((question) => {
          const answer = answersById.get(question.id);
          return {
            id: question.id,
            text: { ...question.text },
            answer: answer ? { entryId: answer.entryId, answeredAt: answer.createdAt.toISOString() } : null,
            snoozedUntil: !answer && isSnoozed(question.id, snoozes, today) ? (snoozes.get(question.id) ?? null) : null,
          };
        }),
      })),
      themes: MEMOIR_CHAPTERS.filter((chapter) => chapter.theme).map((chapter) => ({
        id: chapter.id,
        title: { ...chapter.title },
        questionCount: chapter.questions.length,
      })),
      progress: {
        answered,
        total: questions.length,
        words,
        estimatedPages: Math.ceil(words / WORDS_PER_PAGE),
      },
      photoAnswers: photoAnswers.map((answer) => ({ entryId: answer.entryId, answeredAt: answer.createdAt.toISOString() })),
    };
  }

  async start(userId: number, dto: StartMemoirDto): Promise<MemoirOverviewDto> {
    if (await this.programRepository.exists({ where: { userId } })) {
      throw apiError(ConflictException, 'MEMOIR_ALREADY_STARTED');
    }
    this.assertTimeZone(dto.timeZone);

    const diaryId = dto.diaryId
      ? await this.requireOwnedDiaryId(userId, dto.diaryId)
      : await this.findOrCreateDiaryId(userId, dto.diaryName ?? '');
    const answered = await this.loadAnsweredIds(userId);
    const themes = normalizeMemoirThemes(dto.themes ?? []);
    const now = new Date();

    try {
      await this.programRepository.insert({
        userId,
        diaryId,
        status: 'active',
        emailEnabled: dto.emailEnabled,
        deliveryWeekday: dto.deliveryWeekday,
        timeZone: dto.timeZone,
        themes,
        currentQuestionId: nextUnansweredQuestion(null, answered, themes)?.id ?? null,
        currentQuestionAt: now,
        nextDeliveryAt: nextWeeklyDelivery(now, dto.deliveryWeekday, dto.timeZone),
      });
    } catch (error: unknown) {
      if ((error as { code?: string }).code === '23505') {
        throw apiError(ConflictException, 'MEMOIR_ALREADY_STARTED');
      }
      throw error;
    }

    return this.getOverview(userId);
  }

  async update(userId: number, dto: UpdateMemoirDto): Promise<MemoirOverviewDto> {
    const program = await this.requireProgram(userId);
    if (dto.timeZone !== undefined) this.assertTimeZone(dto.timeZone);
    if (dto.diaryId !== undefined) program.diaryId = await this.requireOwnedDiaryId(userId, dto.diaryId);

    const reschedule =
      (dto.deliveryWeekday !== undefined && dto.deliveryWeekday !== program.deliveryWeekday) ||
      (dto.timeZone !== undefined && dto.timeZone !== program.timeZone) ||
      (dto.status === 'active' && program.status === 'paused');

    program.emailEnabled = dto.emailEnabled ?? program.emailEnabled;
    program.deliveryWeekday = dto.deliveryWeekday ?? program.deliveryWeekday;
    program.timeZone = dto.timeZone ?? program.timeZone;
    program.status = dto.status ?? program.status;
    if (reschedule) {
      program.nextDeliveryAt = nextWeeklyDelivery(new Date(), program.deliveryWeekday, program.timeZone);
    }

    if (dto.themes !== undefined && this.changeThemes(program, normalizeMemoirThemes(dto.themes))) {
      // This week's question left with its theme, or a new theme follows a finished memoir: offer the next one now
      await this.moveToNextQuestion(program, await this.loadAnsweredIds(userId), await this.loadSnoozes(program.id));
    } else {
      await this.programRepository.save(program);
    }
    return this.getOverview(userId);
  }

  /** Sets the program's themes; true when this week's question has to be replaced for them. */
  private changeThemes(program: MemoirProgram, themes: string[]): boolean {
    const before = program.themes;
    program.themes = themes;
    if (themes.join() === before.join()) return false;
    const current = program.currentQuestionId ? findMemoirQuestion(program.currentQuestionId) : undefined;
    return !current || !memoirQuestionsFor(themes).includes(current);
  }

  /** Stops the program; answers stay in the journal and count again if the memoir is restarted. */
  async leave(userId: number): Promise<MemoirLeftDto> {
    await this.programRepository.delete({ userId });
    return { success: true };
  }

  /** Replaces this week's question with the next one in the queue without waiting for the weekly delivery. */
  async skip(userId: number): Promise<MemoirOverviewDto> {
    const program = await this.requireProgram(userId);
    await this.moveToNextQuestion(program, await this.loadAnsweredIds(userId), await this.loadSnoozes(program.id));
    return this.getOverview(userId);
  }

  /**
   * "Not this week": sets this week's question aside until the writer's day of the fourth weekly
   * delivery from now, in the program's time zone, and offers the next question in its place.
   */
  async snooze(userId: number): Promise<MemoirOverviewDto> {
    const program = await this.requireProgram(userId);
    const answered = await this.loadAnsweredIds(userId);
    const questionId = program.currentQuestionId;
    if (!questionId || answered.has(questionId)) {
      throw apiError(ConflictException, 'MEMOIR_NO_OPEN_QUESTION');
    }
    const snoozedUntil = memoirSnoozeReturnDay(new Date(), program.deliveryWeekday, memoirTimeZone(program.timeZone));
    await this.snoozeRepository.upsert({ programId: program.id, questionId, snoozedUntil }, ['programId', 'questionId']);

    const snoozes = new Map(await this.loadSnoozes(program.id)).set(questionId, snoozedUntil);
    await this.moveToNextQuestion(program, answered, snoozes);
    return this.getOverview(userId);
  }

  /** Offers the next question in the queue now; a set-aside question that comes back leaves the set-aside list. */
  private async moveToNextQuestion(program: MemoirProgram, answered: Set<string>, snoozes: MemoirSnoozes): Promise<void> {
    const today = localDateIn(new Date(), memoirTimeZone(program.timeZone));
    const next = nextQueuedQuestion(program.currentQuestionId, answered, snoozes, today, program.themes);
    program.currentQuestionId = next?.id ?? null;
    program.currentQuestionAt = new Date();
    await this.programRepository.save(program);
    if (next && snoozes.has(next.id)) {
      await this.snoozeRepository.delete({ programId: program.id, questionId: next.id });
    }
  }

  private async toProgramDto(userId: number, program: MemoirProgram): Promise<MemoirProgramDto> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: { id: true, email: true, emailVerified: true },
    });

    return {
      diaryId: program.diaryId,
      status: program.status,
      emailEnabled: program.emailEnabled,
      emailAvailable: canReceiveEmail(user?.email, user?.emailVerified) && this.emailService.isConfigured(),
      deliveryWeekday: program.deliveryWeekday,
      timeZone: program.timeZone,
      themes: [...program.themes],
      currentQuestionId: program.currentQuestionId,
      nextDeliveryAt: program.nextDeliveryAt.toISOString(),
      startedAt: program.createdAt.toISOString(),
    };
  }

  private async requireProgram(userId: number): Promise<MemoirProgram> {
    const program = await this.programRepository.findOne({ where: { userId } });
    if (!program) {
      throw apiError(NotFoundException, 'MEMOIR_NOT_STARTED');
    }
    return program;
  }

  private assertTimeZone(timeZone: string): void {
    if (!isValidTimeZone(timeZone)) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Unknown time zone');
    }
  }

  /**
   * The writer's own diary the memoir is kept in. A shared one (with co-writers or invites) is refused (`409
   * SHARED_DIARY_LOCKED_OUT`): the memoir is the writer's own, as a memoir diary cannot be shared (ADR 0026).
   */
  private async requireOwnedDiaryId(userId: number, diaryId: number): Promise<number> {
    const diary = await this.diaryRepository.findOne({ where: { id: diaryId, userId } });
    if (!diary) {
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }
    if (await this.diariesService.isShared(diary.id)) {
      throw apiError(ConflictException, 'SHARED_DIARY_LOCKED_OUT');
    }
    return diary.id;
  }

  /**
   * Restarting the memoir with the name of an existing diary (in any case) continues in that diary
   * instead of failing, also when a parallel request has just created it.
   */
  private async findOrCreateDiaryId(userId: number, name: string): Promise<number> {
    const existing = await this.diariesService.findByName(userId, name);
    if (existing) {
      return existing.id;
    }
    try {
      const diary = await this.diariesService.create(userId, { name, icon: MEMOIR_DIARY_ICON, visibility: 'private' });
      return diary.id;
    } catch (error) {
      const created = error instanceof ConflictException ? await this.diariesService.findByName(userId, name) : null;
      if (!created) throw error;
      return created.id;
    }
  }

  private async loadAnsweredIds(userId: number): Promise<Set<string>> {
    const answers = await this.answerRepository.find({
      where: { userId },
      relations: { entry: true },
      select: { questionId: true, entryId: true, entry: { id: true } },
    });
    return new Set(answers.filter((answer) => answer.entry).map((answer) => answer.questionId));
  }

  private async loadSnoozes(programId: number): Promise<Map<string, string>> {
    const snoozes = await this.snoozeRepository.find({
      where: { programId },
      select: { questionId: true, snoozedUntil: true },
    });
    return new Map(snoozes.map((snooze) => [snooze.questionId, snooze.snoozedUntil]));
  }

  /**
   * Answers whose entry is in the recycle bin load without it and count as unanswered. A locked answer
   * still counts as answered, but its words only while the request is unlocked.
   */
  private async loadAnswers(userId: number): Promise<AnswerSummary[]> {
    const answers = await this.answerRepository.find({
      where: { userId },
      relations: { entry: true },
      select: {
        questionId: true,
        entryId: true,
        createdAt: true,
        entry: { id: true, userId: true, content: true, isLocked: true, diaryLocked: true },
      },
    });
    return answers.flatMap(({ entry, ...answer }) =>
      entry
        ? [{
            questionId: answer.questionId,
            entryId: answer.entryId,
            createdAt: answer.createdAt,
            content: isEntryWithheld(entry) ? '' : entry.content,
          }]
        : [],
    );
  }

  /** Photo stories, newest first, read like answers: those in the recycle bin left out, locked ones without words. */
  private async loadPhotoAnswers(userId: number): Promise<Omit<AnswerSummary, 'questionId'>[]> {
    const answers = await this.photoAnswerRepository.find({
      where: { userId },
      relations: { entry: true },
      select: {
        entryId: true,
        createdAt: true,
        entry: { id: true, userId: true, content: true, isLocked: true, diaryLocked: true },
      },
      order: { createdAt: 'DESC', entryId: 'DESC' },
    });
    return answers.flatMap(({ entry, entryId, createdAt }) =>
      entry ? [{ entryId, createdAt, content: isEntryWithheld(entry) ? '' : entry.content }] : [],
    );
  }
}
