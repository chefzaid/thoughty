import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { apiError } from '@/common/errors';
import type { DiaryInvitesResponseDto, DiaryWriterDto, SharedDiaryDto } from './dto';
import { DiaryMembersService } from './diary-members.service';
import { PENDING_INVITES_SQL } from './shared-diaries.sql';

interface InviteRow {
  diary_id: number;
  name: string;
  icon: string;
  color: string | null;
  created_at: Date;
  owner: DiaryWriterDto;
}

/** The invites a writer received to write in others' diaries: listed, accepted or declined (ADR 0026). */
@Injectable()
export class DiaryInvitesService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly members: DiaryMembersService,
  ) {}

  async list(userId: number): Promise<DiaryInvitesResponseDto> {
    const rows = (await this.dataSource.query(PENDING_INVITES_SQL, [userId])) as InviteRow[];
    return {
      invites: rows.map((row) => ({
        diary: { id: row.diary_id, name: row.name, icon: row.icon, color: row.color },
        owner: row.owner,
        invitedAt: new Date(row.created_at).toISOString(),
      })),
    };
  }

  /** The writer joins the diary as a co-writer, and it shows among their diaries. */
  async accept(userId: number, diaryId: number): Promise<SharedDiaryDto> {
    const accepted = (await this.dataSource.query(
      `UPDATE diary_members SET status = 'active', joined_at = CURRENT_TIMESTAMP
        WHERE diary_id = $2 AND user_id = $1 AND status = 'invited'
          AND EXISTS (SELECT 1 FROM diaries d JOIN users o ON o.id = d.user_id AND o.deleted_at IS NULL WHERE d.id = $2)
        RETURNING id`,
      [userId, diaryId],
    )) as [unknown[], number];
    if (accepted[1] === 0) {
      throw apiError(NotFoundException, 'SHARED_DIARY_INVITE_NOT_FOUND');
    }
    const diary = (await this.members.sharedWithMe(userId)).find((shared) => shared.id === diaryId);
    if (!diary) {
      throw apiError(NotFoundException, 'SHARED_DIARY_INVITE_NOT_FOUND');
    }
    return diary;
  }

  /** The writer turns the invite down; the owner sees it gone from the diary's members. */
  async decline(userId: number, diaryId: number): Promise<{ success: boolean }> {
    const declined = (await this.dataSource.query(
      `DELETE FROM diary_members WHERE diary_id = $2 AND user_id = $1 AND status = 'invited' RETURNING id`,
      [userId, diaryId],
    )) as [unknown[], number];
    if (declined[1] === 0) {
      throw apiError(NotFoundException, 'SHARED_DIARY_INVITE_NOT_FOUND');
    }
    return { success: true };
  }
}
