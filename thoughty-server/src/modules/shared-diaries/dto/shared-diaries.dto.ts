import { ApiProperty } from '@nestjs/swagger';
import { APP_LIMITS } from '@/common/app-settings/app-limits';
import { DIARY_MEMBER_ROLES, DIARY_MEMBER_STATUSES } from '@/database/entities';
import type { DiaryMemberRole, DiaryMemberStatus } from '@/database/entities';
import { DiaryResponseDto } from '@/modules/diaries/dto';

/** A writer in a shared diary, as the feed shows writers. */
export class DiaryWriterDto {
  @ApiProperty({ example: 2 })
  id!: number;

  @ApiProperty({ example: 'maya' })
  username!: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  avatarUrl!: string | null;
}

/** A member of a shared diary, or a writer invited to it. */
export class DiaryMemberDto {
  @ApiProperty({ type: DiaryWriterDto })
  writer!: DiaryWriterDto;

  @ApiProperty({ enum: DIARY_MEMBER_ROLES, example: 'coWriter' })
  role!: DiaryMemberRole;

  @ApiProperty({ enum: DIARY_MEMBER_STATUSES, example: 'active', description: '`invited` until the writer accepts' })
  status!: DiaryMemberStatus;

  @ApiProperty({ example: '2026-12-01T09:30:00.000Z', description: 'When the writer was invited (the owner: when the diary was first shared)' })
  invitedAt!: string;

  @ApiProperty({ type: String, nullable: true, example: '2026-12-01T10:00:00.000Z', description: 'When the invite was accepted; null while invited' })
  joinedAt!: string | null;
}

export class DiaryMembersResponseDto {
  @ApiProperty({
    type: [DiaryMemberDto],
    description: 'The owner first, then the co-writers and the pending invites; writers blocked either way with you and deleted accounts are left out',
  })
  members!: DiaryMemberDto[];

  @ApiProperty({ example: true, description: 'Whether you own the diary, and so may invite and remove writers' })
  isOwner!: boolean;

  @ApiProperty({ example: APP_LIMITS.sharedDiaryMembers.default, description: 'The most writers the diary holds, its owner and pending invites included (the `sharedDiaryMembers` limit in effect)' })
  limit!: number;
}

/** A diary another writer shared with you, which you write in as a co-writer. */
export class SharedDiaryDto extends DiaryResponseDto {
  @ApiProperty({ type: DiaryWriterDto, description: 'The writer who owns the diary' })
  owner!: DiaryWriterDto;

  @ApiProperty({ example: '2026-12-01T10:00:00.000Z', description: 'When you accepted the invite' })
  joinedAt!: string;
}

/** The diary an invite is to, by its name, icon and colour only. */
export class InvitedDiaryDto {
  @ApiProperty({ example: 12 })
  id!: number;

  @ApiProperty({ example: 'Our family' })
  name!: string;

  @ApiProperty({ example: '📓' })
  icon!: string;

  @ApiProperty({ type: String, nullable: true, example: '#2A9D8F' })
  color!: string | null;
}

/** An invite to write in another writer's diary, waiting for your answer. */
export class DiaryInviteDto {
  @ApiProperty({ type: InvitedDiaryDto })
  diary!: InvitedDiaryDto;

  @ApiProperty({ type: DiaryWriterDto, description: 'The owner, who sent the invite' })
  owner!: DiaryWriterDto;

  @ApiProperty({ example: '2026-12-01T09:30:00.000Z' })
  invitedAt!: string;
}

export class DiaryInvitesResponseDto {
  @ApiProperty({ type: [DiaryInviteDto], description: 'Newest first' })
  invites!: DiaryInviteDto[];
}
