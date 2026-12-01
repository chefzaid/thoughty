import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsOptional, Max, Min } from 'class-validator';
import { StrictBoolean, StrictInt } from '@/common/validation';
import { EntryAuthorDto } from '@/modules/entries/dto/entry-response.dto';

/** How long a deleted entry stays in the recycle bin before it is removed for good. */
export const RECYCLE_BIN_RETENTION_DAYS = 30;
export const RECYCLE_BIN_PAGE_SIZE_MAX = 50;
export const RECYCLE_BIN_SELECTION_MAX = 100;

export class RecycleBinQueryDto {
  @ApiPropertyOptional({ example: 1, minimum: 1, default: 1 })
  @IsOptional()
  @StrictInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: RECYCLE_BIN_PAGE_SIZE_MAX, default: 20 })
  @IsOptional()
  @StrictInt()
  @Min(1)
  @Max(RECYCLE_BIN_PAGE_SIZE_MAX)
  limit?: number = 20;
}

export class RecycleBinSelectionDto {
  @ApiProperty({ example: [12, 15], type: [Number], description: 'Entries in the recycle bin' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(RECYCLE_BIN_SELECTION_MAX)
  @StrictInt({ each: true })
  @Min(1, { each: true })
  ids!: number[];
}

export class RecycleBinRestoreDto extends RecycleBinSelectionDto {
  @ApiPropertyOptional({
    example: true,
    default: false,
    description: 'Put each entry back where it was in its day (an undo right after deleting it) instead of at the end of the day',
  })
  @IsOptional()
  @StrictBoolean()
  inPlace?: boolean;
}

export class TrashedEntryDto {
  @ApiProperty({ example: 12 })
  id!: number;

  @ApiProperty({ example: '2026-10-21', format: 'date' })
  date!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Morning walk by the river' })
  title!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '08:30', description: 'Time of day (HH:MM), or null' })
  timeOfDay!: string | null;

  @ApiProperty({ example: 'Walked by the river before work and finally felt rested.' })
  content!: string;

  @ApiProperty({ enum: ['plain', 'markdown'], example: 'plain' })
  format!: 'plain' | 'markdown';

  @ApiProperty({ type: [String], example: ['walks'] })
  tags!: string[];

  @ApiProperty({ type: Number, nullable: true, example: 2, description: 'Diary the entry returns to; null when that diary is gone' })
  diaryId!: number | null;

  @ApiProperty({ type: String, nullable: true, example: 'Daily Journal' })
  diaryName!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '📓' })
  diaryIcon!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '#2A9D8F' })
  diaryColor!: string | null;

  @ApiProperty({ example: 1, description: 'Files kept with the entry until it is restored or removed' })
  attachmentCount!: number;

  @ApiProperty({
    example: null,
    type: String,
    format: 'date-time',
    nullable: true,
    description:
      'When a sealed time capsule opens; null otherwise. A sealed entry shows no title, text or tags, and once ' +
      'restored after that time it opens on the next run of the worker.',
  })
  sealedUntil!: string | null;

  @ApiProperty({ description: 'Whether the entry is locked behind the PIN and this request is not unlocked: no text or tags then', example: false })
  withheld!: boolean;

  @ApiProperty({ example: '2026-10-22T08:30:00.000Z', format: 'date-time' })
  deletedAt!: string;

  @ApiProperty({ example: '2026-11-21T08:30:00.000Z', format: 'date-time', description: 'When the entry is removed for good' })
  purgeAt!: string;

  @ApiPropertyOptional({
    type: EntryAuthorDto,
    description: 'Another member’s entry of a diary shared with you, or one a co-writer left behind: who wrote it',
  })
  author?: EntryAuthorDto;
}

export class RecycleBinListResponseDto {
  @ApiProperty({ type: [TrashedEntryDto] })
  entries!: TrashedEntryDto[];

  @ApiProperty({ example: 1 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 1 })
  totalPages!: number;

  @ApiProperty({ example: RECYCLE_BIN_RETENTION_DAYS })
  retentionDays!: number;
}

export class RecycleBinRestoreResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 2 })
  restoredCount!: number;

  @ApiProperty({
    example: 0,
    description: 'Restored entries whose diary no longer exists and went to the default diary',
  })
  movedToDefaultCount!: number;
}

export class RecycleBinDeleteResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 2 })
  deletedCount!: number;
}
