import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn } from 'class-validator';
import { StrictInt } from '@/common/validation';
import { ENTRY_EXTRA_DIARY_LIMIT } from '@/database/entities';

/** The other diaries an entry is shown in, besides its home (ADR 0027). */
export class SetEntryDiariesDto {
  @ApiProperty({
    type: [Number],
    description:
      `Every other diary the entry is to be shown in, at most ${ENTRY_EXTRA_DIARY_LIMIT}: your own or one shared ` +
      'with you. Its home is left out if named; an empty list shows it in its home only.',
    example: [4, 7],
  })
  @IsArray()
  @ArrayMaxSize(ENTRY_EXTRA_DIARY_LIMIT + 1)
  @StrictInt({ each: true })
  diaryIds!: number[];
}

export class EntryDiariesResponseDto {
  @ApiProperty({ type: [Number], description: 'The other diaries the entry is now shown in, besides its home', example: [4, 7] })
  diaryIds!: number[];
}

export const BULK_ENTRY_DIARY_ACTIONS = ['add', 'remove'] as const;
export type BulkEntryDiaryAction = (typeof BULK_ENTRY_DIARY_ACTIONS)[number];

/** Shows many of the writer's entries in one more diary, or takes them out of it. */
export class BulkEntryDiariesDto {
  @ApiProperty({ type: [Number], description: 'Your entries' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @StrictInt({ each: true })
  ids!: number[];

  @ApiProperty({ description: 'The diary to show them in, or to take them out of', example: 4 })
  @StrictInt()
  diaryId!: number;

  @ApiProperty({ enum: BULK_ENTRY_DIARY_ACTIONS, example: 'add' })
  @IsIn(BULK_ENTRY_DIARY_ACTIONS)
  action!: BulkEntryDiaryAction;
}

export class BulkEntryDiariesResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ description: 'How many entries were added to the diary, or taken out of it', example: 3 })
  affectedCount!: number;

  @ApiProperty({
    description:
      'How many were left as they were: already there or homed there, locked, sealed (for a shared diary), in the ' +
      `memoir's diary, or already in ${ENTRY_EXTRA_DIARY_LIMIT} other diaries`,
    example: 1,
  })
  skippedCount!: number;
}
