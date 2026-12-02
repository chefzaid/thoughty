import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

/** What deleting a diary does with your entries also shown in other diaries (ADR 0027). */
export const DIARY_DELETION_CHOICES = ['keep', 'delete'] as const;
export type DiaryDeletionChoice = (typeof DIARY_DELETION_CHOICES)[number];

/** What deleting a diary does with your entries only in it (ADR 0027). */
export const DIARY_ONLY_HERE_CHOICES = ['move', 'bin'] as const;
export type DiaryOnlyHereChoice = (typeof DIARY_ONLY_HERE_CHOICES)[number];

/** The writer's answers for both kinds of entries; each is required only while there are entries of its kind. */
export interface DiaryDeletionChoices {
  readonly onlyHere?: DiaryOnlyHereChoice;
  readonly alsoElsewhere?: DiaryDeletionChoice;
}

export class DeleteDiaryQueryDto {
  @ApiPropertyOptional({
    enum: DIARY_ONLY_HERE_CHOICES,
    description:
      'Your entries only in this diary: `move` moves them to your default diary, `bin` sends them to the recycle bin. ' +
      'Required while there are any.',
  })
  @IsOptional()
  @IsIn(DIARY_ONLY_HERE_CHOICES)
  onlyHere?: DiaryOnlyHereChoice;

  @ApiPropertyOptional({
    enum: DIARY_DELETION_CHOICES,
    description:
      'Your entries also in other diaries: `keep` removes them from this diary only (they stay in the others), ' +
      '`delete` sends them to the recycle bin from every diary. Required while there are any.',
  })
  @IsOptional()
  @IsIn(DIARY_DELETION_CHOICES)
  alsoElsewhere?: DiaryDeletionChoice;
}

/** How many of your entries deleting the diary touches, for the questions it asks first. */
export class DiaryDeletionPreviewDto {
  @ApiProperty({ description: 'Your entries only in this diary: what `onlyHere` decides', example: 12 })
  onlyHere!: number;

  @ApiProperty({
    description: 'Your entries in this diary and also in others, homed here or shown here: what `alsoElsewhere` decides',
    example: 3,
  })
  alsoElsewhere!: number;
}
