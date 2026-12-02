// Creating and editing one entry: its text and details, visibility, flags and task list items.
import {
  IsString,
  IsArray,
  IsOptional,
  IsEnum,
  IsDateString,
  MaxLength,
  ArrayMaxSize,
  Min,
  Matches,
  Max,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { SealEntryDto } from './entry-seal.dto';
import { EntryLocationDto } from './entry-location.dto';
import { MAX_ENTRY_TITLE_LENGTH, TIME_OF_DAY_PATTERN } from '@/common/utils/entry-order.util';
import { MAX_FEELING_LENGTH, MAX_FEELINGS, MAX_MOOD, MIN_MOOD } from '@/common/utils/entry-mood.util';
import { StrictBoolean, StrictInt } from '@/common/validation';
import { ENTRY_VISIBILITIES, type EntryVisibilityLevel } from '@/database/entities/entry.entity';
import { ENTRY_EXTRA_DIARY_LIMIT } from '@/database/entities/entry-diary.entity';
import { EntryAudienceInputDto } from '@/modules/audiences/dto';

const VISIBILITY_DESCRIPTION =
  'Who reads it: its writer alone (`private`), the public feed (`public`), or only the approved followers in ' +
  '`audience` (`selected`)';
const AUDIENCE_DESCRIPTION =
  'With `selected`, who it is shared with: required for an entry not shared with selected people yet, kept as it ' +
  'is when left out otherwise; ignored for any other visibility, which takes its readers away';

/** The longest task text a tick can name (a task is one line of an entry). */
export const MAX_TASK_TEXT_LENGTH = 10_000;

const TITLE_DESCRIPTION = 'Optional one-line title; empty or null removes it';
const TIME_OF_DAY_DESCRIPTION =
  'Optional time of day on a 24-hour clock (HH:MM); null removes it. Same-day entries without a time ' +
  'come first in their manual order, then those with one, earliest first. It never changes the ' +
  'same-day index that cross-references use.';
const MOOD_DESCRIPTION =
  'Optional mood check-in from 1 (very low) to 5 (very good); null removes it. It is private: the public ' +
  'feed never shows it.';
const FEELINGS_DESCRIPTION =
  'Optional feeling words with the mood: curated ones by their English name, or the writer\'s own words. ' +
  'Stored lowercase without duplicates; an empty list removes them.';

const LOCATION_DESCRIPTION =
  'Optional place the entry was written: a name, coordinates, or both; null (or a place with neither) removes it. ' +
  'It is private: the public feed, share links and books never show it, and exports carry it only when asked to.';

/** Title, time of day, mood and place, shared by creating and editing; left out of an edit, they stay as they are. */
class EntryDetailsDto {
  @ApiPropertyOptional({ description: TITLE_DESCRIPTION, type: String, nullable: true, maxLength: MAX_ENTRY_TITLE_LENGTH, example: 'Morning walk by the river' })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_ENTRY_TITLE_LENGTH, { message: `Title exceeds maximum length of ${MAX_ENTRY_TITLE_LENGTH} characters` })
  @Matches(/^[^\r\n]*$/, { message: 'Title must be one line' })
  title?: string | null;

  @ApiPropertyOptional({ description: TIME_OF_DAY_DESCRIPTION, type: String, nullable: true, example: '08:30' })
  @ValidateIf((_, value) => value !== null && value !== undefined && value !== '')
  @Matches(TIME_OF_DAY_PATTERN, { message: 'Time of day must be HH:MM' })
  timeOfDay?: string | null;

  @ApiPropertyOptional({ description: MOOD_DESCRIPTION, type: Number, nullable: true, minimum: MIN_MOOD, maximum: MAX_MOOD, example: 4 })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @StrictInt({ message: 'Mood must be a whole number from 1 to 5' })
  @Min(MIN_MOOD)
  @Max(MAX_MOOD)
  mood?: number | null;

  @ApiPropertyOptional({ description: FEELINGS_DESCRIPTION, type: [String], maxItems: MAX_FEELINGS, example: ['calm', 'grateful'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_FEELINGS, { message: `Maximum ${MAX_FEELINGS} feelings allowed` })
  @IsString({ each: true })
  @MaxLength(MAX_FEELING_LENGTH, { each: true, message: `Feeling exceeds maximum length of ${MAX_FEELING_LENGTH} characters` })
  feelings?: string[];

  @ApiPropertyOptional({ description: LOCATION_DESCRIPTION, type: EntryLocationDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => EntryLocationDto)
  location?: EntryLocationDto | null;
}

const ENTRY_TEXT_DESCRIPTION =
  'Entry content. A Markdown entry places one of its attachments with `![alt text](attachment:<id>)`: a ' +
  'reference stays when the attachment is on this entry, is the writer\'s and on no entry yet (it then joins ' +
  'the entry), or was already in the saved text; any other becomes its alt text.';

export class CreateEntryDto extends EntryDetailsDto {
  @ApiProperty({ description: ENTRY_TEXT_DESCRIPTION })
  @IsString()
  @MaxLength(50000, { message: 'Content exceeds maximum length of 50000 characters' })
  text: string;

  @ApiProperty({ description: 'Tags for the entry', type: [String] })
  @IsArray()
  @ArrayMaxSize(20, { message: 'Maximum 20 tags allowed' })
  @IsString({ each: true })
  @MaxLength(50, { each: true, message: 'Tag exceeds maximum length of 50 characters' })
  tags: string[];

  @ApiPropertyOptional({ description: 'Entry date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional({ enum: ENTRY_VISIBILITIES, default: 'private', description: VISIBILITY_DESCRIPTION })
  @IsOptional()
  @IsEnum(ENTRY_VISIBILITIES)
  visibility?: EntryVisibilityLevel;

  @ApiPropertyOptional({ type: EntryAudienceInputDto, description: AUDIENCE_DESCRIPTION })
  @IsOptional()
  @ValidateNested()
  @Type(() => EntryAudienceInputDto)
  audience?: EntryAudienceInputDto;

  @ApiPropertyOptional({ description: 'Diary ID' })
  @IsOptional()
  @StrictInt()
  diaryId?: number;

  @ApiPropertyOptional({
    type: [Number],
    description:
      'Other diaries to show the entry in besides its home `diaryId`, at most 10 (ADR 0027): your own or shared with ' +
      'you, never a locked diary or the memoir’s, and no shared diary for a sealed entry.',
    example: [4],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(ENTRY_EXTRA_DIARY_LIMIT + 1)
  @StrictInt({ each: true })
  alsoInDiaryIds?: number[];

  @ApiPropertyOptional({ enum: ['plain', 'markdown'], default: 'plain' })
  @IsOptional()
  @IsEnum(['plain', 'markdown'])
  format?: 'plain' | 'markdown';

  @ApiPropertyOptional({
    type: SealEntryDto,
    description:
      'Seals the entry as a time capsule until this local date and hour: its title, text, tags, mood and ' +
      'attachments stay hidden everywhere, it stays private and cannot be edited until it opens, then it is ' +
      'emailed to the writer and shown in Highlights.',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => SealEntryDto)
  seal?: SealEntryDto;
}

export class UpdateEntryDto extends EntryDetailsDto {
  @ApiProperty({ description: ENTRY_TEXT_DESCRIPTION })
  @IsString()
  @MaxLength(50000)
  text: string;

  @ApiProperty({ description: 'Tags for the entry', type: [String] })
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  tags: string[];

  @ApiProperty({ description: 'Entry date (YYYY-MM-DD)' })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({ enum: ENTRY_VISIBILITIES, description: VISIBILITY_DESCRIPTION })
  @IsOptional()
  @IsEnum(ENTRY_VISIBILITIES)
  visibility?: EntryVisibilityLevel;

  @ApiPropertyOptional({ type: EntryAudienceInputDto, description: AUDIENCE_DESCRIPTION })
  @IsOptional()
  @ValidateNested()
  @Type(() => EntryAudienceInputDto)
  audience?: EntryAudienceInputDto;

  @ApiPropertyOptional({ enum: ['plain', 'markdown'], default: 'plain' })
  @IsOptional()
  @IsEnum(['plain', 'markdown'])
  format?: 'plain' | 'markdown';
}

export class UpdateVisibilityDto {
  @ApiProperty({ enum: ENTRY_VISIBILITIES, description: VISIBILITY_DESCRIPTION })
  @IsEnum(ENTRY_VISIBILITIES)
  visibility: EntryVisibilityLevel;

  @ApiPropertyOptional({ type: EntryAudienceInputDto, description: AUDIENCE_DESCRIPTION })
  @IsOptional()
  @ValidateNested()
  @Type(() => EntryAudienceInputDto)
  audience?: EntryAudienceInputDto;
}

export class UpdateFavoriteDto {
  @ApiProperty({ description: 'Whether the entry is a favorite' })
  @StrictBoolean()
  isFavorite: boolean;
}

export class UpdateArchivedDto {
  @ApiProperty({ description: 'Whether the entry is archived' })
  @StrictBoolean()
  isArchived: boolean;
}

export class UpdatePinnedDto {
  @ApiProperty({ description: 'Whether the entry is pinned' })
  @StrictBoolean()
  isPinned: boolean;
}

export class UpdateEntryTaskDto {
  @ApiProperty({
    description:
      'Line of the entry text holding the task list item (`- [ ]` or `- [x]`), counted from 0. Only Markdown ' +
      'entries have task lists.',
    minimum: 0,
    example: 2,
  })
  @StrictInt({ message: 'Line must be a whole number' })
  @Min(0)
  line: number;

  @ApiProperty({ description: 'Whether the task is done', example: true })
  @StrictBoolean()
  checked: boolean;

  @ApiPropertyOptional({
    description:
      'The task as last read (an open task\'s `text`). When given, the tick applies only if the task on `line` ' +
      'still reads this way, so an entry edited meanwhile never has the wrong line ticked.',
    maxLength: MAX_TASK_TEXT_LENGTH,
    example: 'Call the bank',
  })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_TASK_TEXT_LENGTH)
  text?: string;
}
