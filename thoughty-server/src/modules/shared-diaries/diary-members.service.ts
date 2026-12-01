import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';
import { apiError } from '@/common/errors';
import { activityFor, notifyRealtime } from '@/common/realtime/realtime-events';
import { AppSettingsService } from '@/common/app-settings';
import { type DiaryMemberRole, type DiaryMemberStatus } from '@/database/entities';
import { CAN_WRITE_TO_SQL } from '@/modules/messages/conversations.sql';
import type { DiaryMembersResponseDto, DiaryWriterDto, SharedDiaryDto } from './dto';
import { leaveSharedDiary } from './shared-diary-departure';
import {
  DIARY_MEMBERS_SQL,
  MEMBER_COUNT_SQL,
  OWN_MEMBERSHIP_SQL,
  SHAREABLE_DIARY_SQL,
  SHARED_WITH_ME_SQL,
} from './shared-diaries.sql';

interface MemberRow {
  writer: DiaryWriterDto;
  role: DiaryMemberRole;
  status: DiaryMemberStatus;
  created_at: Date;
  joined_at: Date | null;
}

interface MembershipRow {
  role: DiaryMemberRole;
  status: DiaryMemberStatus;
  owner_id: number;
}

interface SharedDiaryRow {
  id: number;
  user_id: number;
  name: string;
  icon: string;
  color: string | null;
  ai_mode: SharedDiaryDto['aiMode'];
  default_template_id: string | null;
  created_at: Date;
  joined_at: Date;
  owner: DiaryWriterDto;
  co_writer_count: number;
}

const iso = (value: Date | null): string | null => (value ? new Date(value).toISOString() : null);

/** A template every writer has, which a diary's default template is when it starts with this. */
const BUILT_IN_TEMPLATE_PREFIX = 'builtin-';

/**
 * A diary shared with its co-writer, as the diaries list describes it (ADR 0026, slice 4): its name, icon, colour and AI
 * mode, which apply to every member's entries; its default template when it is one of the app's own, which every
 * writer has (a template of the owner's own is theirs, and the co-writer's composer starts blank); never the owner's
 * default visibility, goal, position or lock.
 */
function toSharedDiary(row: SharedDiaryRow): SharedDiaryDto {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    // The owner's default visibility, goal and lock are theirs: a co-writer's entries start private
    visibility: 'private',
    isDefault: false,
    position: 0,
    goalType: null,
    goalTarget: null,
    defaultTemplateId: row.default_template_id?.startsWith(BUILT_IN_TEMPLATE_PREFIX) ? row.default_template_id : null,
    isLocked: false,
    aiMode: row.ai_mode,
    createdAt: row.created_at,
    coWriterCount: Number(row.co_writer_count),
    owner: row.owner,
    joinedAt: new Date(row.joined_at).toISOString(),
  };
}

/**
 * A shared diary's members (ADR 0026). Its owner invites writers who follow them and whom they follow (no block
 * either way), up to the `sharedDiaryMembers` limit in effect (Admin › Limits, 20 by default) with the pending
 * invites; a lower limit keeps the members already there. Each invitee accepts or
 * declines (`DiaryInvitesService`). The owner cancels an invite or removes a co-writer, and a co-writer leaves:
 * what they wrote stays in the diary, as the owner's.
 */
@Injectable()
export class DiaryMembersService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly appSettings: AppSettingsService,
  ) {}

  /** The members of a diary the reader owns or is an active member of; any other diary answers as missing. */
  async list(userId: number, diaryId: number): Promise<DiaryMembersResponseDto> {
    const membership = await this.membership(this.dataSource.manager, userId, diaryId);
    const isOwner = membership?.role === 'owner' || (await this.ownsDiary(userId, diaryId));
    if (!isOwner && membership?.status !== 'active') {
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }
    const rows = (await this.dataSource.query(DIARY_MEMBERS_SQL, [userId, diaryId])) as MemberRow[];
    return {
      members: rows.map((row) => ({
        writer: row.writer,
        role: row.role,
        status: row.status,
        invitedAt: new Date(row.created_at).toISOString(),
        joinedAt: iso(row.joined_at),
      })),
      isOwner,
      limit: await this.appSettings.limit('sharedDiaryMembers'),
    };
  }

  /**
   * The owner invites a writer who follows them and whom they follow, neither blocking the other. The first invite
   * makes the owner the diary's first member. Their default diary, a locked diary and their memoir's are not shared.
   */
  async invite(ownerId: number, diaryId: number, writerId: number): Promise<DiaryMembersResponseDto> {
    const [diary] = (await this.dataSource.query(SHAREABLE_DIARY_SQL, [ownerId, diaryId])) as { refused: boolean }[];
    if (!diary) {
      await this.assertNotCoWriter(ownerId, diaryId);
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }
    if (diary.refused) {
      throw apiError(ConflictException, 'SHARED_DIARY_NOT_SHAREABLE');
    }
    if (writerId === ownerId) {
      throw apiError(ConflictException, 'SHARED_DIARY_ALREADY_MEMBER');
    }
    const [target] = (await this.dataSource.query(CAN_WRITE_TO_SQL, [ownerId, writerId])) as { allowed: boolean }[];
    // A writer the owner may not invite answers as missing, so accounts cannot be probed
    if (!target?.allowed) {
      throw apiError(NotFoundException, 'USER_NOT_FOUND');
    }

    const limit = await this.appSettings.limit('sharedDiaryMembers');
    await this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT id FROM diaries WHERE id = $1 FOR UPDATE', [diaryId]);
      if (await this.membership(manager, writerId, diaryId)) {
        throw apiError(ConflictException, 'SHARED_DIARY_ALREADY_MEMBER');
      }
      const [{ count }] = (await manager.query(MEMBER_COUNT_SQL, [diaryId])) as { count: number }[];
      const ownerJoined = Number(count) > 0;
      // The owner's own row counts as one of the writers, before it exists too
      if (Number(count) + (ownerJoined ? 0 : 1) >= limit) {
        throw apiError(ConflictException, 'SHARED_DIARY_FULL');
      }
      if (!ownerJoined) {
        await manager.query(
          `INSERT INTO diary_members (diary_id, user_id, role, status, joined_at)
           VALUES ($1, $2, 'owner', 'active', CURRENT_TIMESTAMP)`,
          [diaryId, ownerId],
        );
      }
      await manager.query(
        `INSERT INTO diary_members (diary_id, user_id, role, status, invited_by) VALUES ($1, $2, 'coWriter', 'invited', $3)`,
        [diaryId, writerId, ownerId],
      );
      await notifyRealtime(manager, activityFor(writerId, ownerId));
    });
    return this.list(ownerId, diaryId);
  }

  /** The owner cancels an invite or removes a co-writer, whose entries stay in the diary as the owner's. */
  async remove(ownerId: number, diaryId: number, writerId: number): Promise<DiaryMembersResponseDto> {
    if (!(await this.ownsDiary(ownerId, diaryId))) {
      await this.assertNotCoWriter(ownerId, diaryId);
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }
    if (writerId === ownerId) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'The owner stays in their diary');
    }
    await this.dataSource.transaction(async (manager) => {
      if (!(await this.membership(manager, writerId, diaryId))) {
        throw apiError(NotFoundException, 'USER_NOT_FOUND');
      }
      await leaveSharedDiary(manager, diaryId, writerId);
    });
    return this.list(ownerId, diaryId);
  }

  /** A co-writer leaves the diary (or turns down an invite they already have); what they wrote stays in it. */
  async leave(userId: number, diaryId: number): Promise<{ success: boolean }> {
    await this.dataSource.transaction(async (manager) => {
      const membership = await this.membership(manager, userId, diaryId);
      if (!membership) {
        throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
      }
      if (membership.role === 'owner') {
        throw apiError(BadRequestException, 'VALIDATION_FAILED', 'The owner stays in their diary');
      }
      await leaveSharedDiary(manager, diaryId, userId);
    });
    return { success: true };
  }

  /** The diaries other writers shared with the reader, who accepted. */
  async sharedWithMe(userId: number): Promise<SharedDiaryDto[]> {
    const rows = (await this.dataSource.query(SHARED_WITH_ME_SQL, [userId])) as SharedDiaryRow[];
    return rows.map(toSharedDiary);
  }

  private async membership(manager: EntityManager, userId: number, diaryId: number): Promise<MembershipRow | null> {
    const [row] = (await manager.query(OWN_MEMBERSHIP_SQL, [userId, diaryId])) as MembershipRow[];
    return row ?? null;
  }

  private async ownsDiary(userId: number, diaryId: number): Promise<boolean> {
    const [row] = (await this.dataSource.query('SELECT 1 FROM diaries WHERE id = $1 AND user_id = $2', [
      diaryId,
      userId,
    ])) as unknown[];
    return Boolean(row);
  }

  /** A co-writer asking for what only the owner does is told so; anyone else is told the diary is missing. */
  private async assertNotCoWriter(userId: number, diaryId: number): Promise<void> {
    const membership = await this.membership(this.dataSource.manager, userId, diaryId);
    if (membership?.status === 'active') {
      throw apiError(ForbiddenException, 'SHARED_DIARY_OWNER_ONLY');
    }
  }
}
