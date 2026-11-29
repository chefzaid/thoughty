import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsString, Length } from 'class-validator';
import { StrictInt } from '@/common/validation';

/** How many writers an entry can name one by one, and a list can hold. */
export const MAX_AUDIENCE_READERS = 500;
/** How many lists an entry can name, and a writer can keep. */
export const MAX_READER_LISTS = 50;
export const READER_LIST_NAME_MAX_LENGTH = 60;

/**
 * Who an entry shared with selected people is for: approved followers named one by one and the writer's lists,
 * kept by reference (a list's members now are who reads it).
 */
export class EntryAudienceInputDto {
  @ApiProperty({
    type: [Number],
    example: [7, 12],
    description: `Approved followers chosen one by one (at most ${MAX_AUDIENCE_READERS})`,
  })
  @IsArray()
  @ArrayMaxSize(MAX_AUDIENCE_READERS)
  @StrictInt({ each: true })
  readerIds!: number[];

  @ApiProperty({
    type: [Number],
    example: [3],
    description: `The writer's own lists whose members read it (at most ${MAX_READER_LISTS})`,
  })
  @IsArray()
  @ArrayMaxSize(MAX_READER_LISTS)
  @StrictInt({ each: true })
  listIds!: number[];
}

export class AudienceWriterDto {
  @ApiProperty({ example: 7 })
  id!: number;

  @ApiProperty({ example: 'maya' })
  username!: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  avatarUrl!: string | null;
}

export class AudienceListRefDto {
  @ApiProperty({ example: 3 })
  id!: number;

  @ApiProperty({ example: 'Family' })
  name!: string;
}

/** Who an entry is shared with, for its writer alone: readers never learn who else was chosen. */
export class EntryAudienceDto {
  @ApiProperty({ type: [AudienceWriterDto], description: 'The writers chosen one by one, by name' })
  readers!: AudienceWriterDto[];

  @ApiProperty({ type: [AudienceListRefDto], description: 'The lists chosen' })
  lists!: AudienceListRefDto[];

  @ApiProperty({
    type: [Number],
    example: [7, 12, 15],
    description:
      'Everyone who can read it now: the chosen writers and the lists’ members who still follow the writer ' +
      '(approved), with no block either way and accounts not deleted',
  })
  readerIds!: number[];
}

export class ReaderListDto {
  @ApiProperty({ example: 3 })
  id!: number;

  @ApiProperty({ example: 'Family' })
  name!: string;

  @ApiProperty({ type: [AudienceWriterDto], description: 'Its members, by name; accounts deleted are left out' })
  members!: AudienceWriterDto[];

  @ApiProperty({
    example: 2,
    description: 'How many entries (outside the recycle bin) are shared with it: they lose its members if it is deleted',
  })
  entryCount!: number;

  @ApiProperty({ example: '2026-11-29T08:30:00.000Z' })
  createdAt!: string;
}

export class ReaderListsResponseDto {
  @ApiProperty({ type: [ReaderListDto], description: 'The current user’s lists, by name' })
  lists!: ReaderListDto[];
}

export class SaveReaderListDto {
  @ApiProperty({
    example: 'Family',
    minLength: 1,
    maxLength: READER_LIST_NAME_MAX_LENGTH,
    description: 'Trimmed; unique among the current user’s lists whatever its case',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, READER_LIST_NAME_MAX_LENGTH)
  name!: string;

  @ApiProperty({
    type: [Number],
    example: [7, 12],
    description: `Its members: approved followers of the current user (at most ${MAX_AUDIENCE_READERS})`,
  })
  @IsArray()
  @ArrayMaxSize(MAX_AUDIENCE_READERS)
  @StrictInt({ each: true })
  memberIds!: number[];
}
