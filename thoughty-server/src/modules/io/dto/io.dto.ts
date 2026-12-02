import { IsString, IsOptional, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StrictBoolean, StrictInt, WritersDay } from '@/common/validation';
import { EntryLocationResponseDto } from '@/modules/entries/dto/entry-location.dto';

export class FormatConfigDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entrySeparator?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sameDaySeparator?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  datePrefix?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dateSuffix?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dateFormat?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tagOpenBracket?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tagCloseBracket?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tagSeparator?: string;

  @ApiPropertyOptional({
    description:
      'Where TXT files keep entry titles: on the header line as --{title:...}, or as the first line under ' +
      'the header (empty when the entry has none)',
    enum: ['header', 'firstLine'],
    default: 'header',
  })
  @IsOptional()
  @IsIn(['header', 'firstLine'])
  titlePlacement?: 'header' | 'firstLine';
}

export class ExportQueryDto {
  @ApiPropertyOptional({
    description:
      'Diary ID to filter export: one of the writer’s own, or one shared with them. A shared diary its owner exports holds ' +
      'every member’s entries the owner may reach, each with its `author` (never another member’s sealed or locked ' +
      'entry, nor their place); a co-writer’s export of it holds their own entries only',
  })
  @IsOptional()
  @StrictInt()
  diaryId?: number;

  @ApiPropertyOptional({ description: 'Include visibility field in export', default: false })
  @IsOptional()
  @StrictBoolean()
  includeVisibility?: boolean;

  @ApiPropertyOptional({
    description: 'Include each entry\'s place (name and coordinates) in a JSON export; every other format leaves places out',
    default: false,
  })
  @IsOptional()
  @StrictBoolean()
  includeLocation?: boolean;

  @ApiPropertyOptional({
    description: 'Export file format; `zip` is a Markdown folder with one file per entry and its attachments',
    enum: ['txt', 'json', 'md', 'csv', 'pdf', 'html', 'epub', 'zip'],
    default: 'txt',
  })
  @IsOptional()
  @IsIn(['txt', 'json', 'md', 'csv', 'pdf', 'html', 'epub', 'zip'])
  format?: 'txt' | 'json' | 'md' | 'csv' | 'pdf' | 'html' | 'epub' | 'zip';

  @ApiPropertyOptional({
    example: '2026-10-31',
    format: 'date',
    description: 'The writer’s own day (the UTC day or the one before or after it), which names the file; the server’s UTC day when left out',
  })
  @IsOptional()
  @WritersDay()
  today?: string;
}

export class PreviewImportDto {
  @ApiProperty({ description: 'File content to preview' })
  @IsString()
  content: string;

  @ApiPropertyOptional({
    enum: ['csv'],
    description: 'The file is CSV (by its extension): it must then be a Thoughty CSV export, by its header. Every other file is recognized by its content',
  })
  @IsOptional()
  @IsIn(['csv'])
  format?: 'csv';

  @ApiPropertyOptional({ description: 'Diary ID: one of the writer’s own, or one shared with them (its entries come in private, as the importer’s)' })
  @IsOptional()
  @StrictInt()
  diaryId?: number;
}

export class ImportDto {
  @ApiProperty({ description: 'File content to import' })
  @IsString()
  content: string;

  @ApiPropertyOptional({
    enum: ['csv'],
    description: 'The file is CSV (by its extension): it must then be a Thoughty CSV export, by its header. Every other file is recognized by its content',
  })
  @IsOptional()
  @IsIn(['csv'])
  format?: 'csv';

  @ApiPropertyOptional({ description: 'Skip duplicate entries', default: true })
  @IsOptional()
  @StrictBoolean()
  skipDuplicates?: boolean;

  @ApiPropertyOptional({ description: 'Diary ID: one of the writer’s own, or one shared with them (its entries come in private, as the importer’s)' })
  @IsOptional()
  @StrictInt()
  diaryId?: number;
}

/** An entry read from the file, before it is imported. */
export class PreviewEntryDto {
  @ApiProperty({ example: '2026-10-21' })
  date: string;

  @ApiProperty({ example: 1 })
  index: number;

  @ApiPropertyOptional()
  title?: string;

  @ApiPropertyOptional({ description: 'Time of day (HH:MM)', example: '08:30' })
  timeOfDay?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  mood?: number;

  @ApiPropertyOptional({ type: [String] })
  feelings?: string[];

  @ApiPropertyOptional({ type: EntryLocationResponseDto, description: 'The place a JSON file gives the entry' })
  location?: EntryLocationResponseDto;

  @ApiProperty({ type: [String] })
  tags: string[];

  @ApiProperty()
  content: string;

  @ApiProperty({ enum: ['plain', 'markdown'] })
  format: 'plain' | 'markdown';

  @ApiPropertyOptional({ enum: ['public', 'private'] })
  visibility?: 'public' | 'private';

  @ApiPropertyOptional({ description: 'The diary the file names for this entry' })
  diaryName?: string;

  @ApiPropertyOptional({ type: [String], description: 'The other diaries the file names for this entry (ADR 0027): the import shows it there again' })
  alsoIn?: string[];

  @ApiPropertyOptional({ description: 'Marked as a favourite (a CSV export or a Markdown archive says so)' })
  isFavorite?: boolean;

  @ApiPropertyOptional({ description: 'Archived (a CSV export or a Markdown archive says so)' })
  isArchived?: boolean;
}

/** An entry in the file that is already in the journal. */
export class PreviewDuplicateDto {
  @ApiProperty({ example: '2026-10-21' })
  date: string;

  @ApiProperty({ description: 'The first 100 characters of the entry' })
  content: string;
}

export class PreviewResponseDto {
  @ApiProperty({ type: [PreviewEntryDto] })
  entries: PreviewEntryDto[];

  @ApiProperty()
  totalCount: number;

  @ApiProperty({ type: [PreviewDuplicateDto] })
  duplicates: PreviewDuplicateDto[];

  @ApiProperty()
  duplicateCount: number;
}

export class ImportResponseDto {
  @ApiProperty()
  success: boolean;

  @ApiProperty()
  importedCount: number;

  @ApiProperty()
  skippedCount: number;

  @ApiProperty()
  totalProcessed: number;

  @ApiProperty({ description: 'Links to the other diaries the file named for its entries (`alsoIn`, ADR 0027) made again', example: 3 })
  alsoInLinkedCount: number;

  @ApiProperty({
    description:
      'Links to other diaries left out: the entry’s own home, a locked diary or home, the memoir’s diary, a diary you may ' +
      'not write in, or past the 10 other diaries an entry may be in',
    example: 0,
  })
  alsoInSkippedCount: number;

  @ApiProperty({ description: 'Diaries the import created for names the file gave that none of yours had', type: [String], example: ['Family'] })
  createdDiaries: string[];
}

/** The TXT file layout in use: the saved settings, with defaults for the ones never saved. */
export class FormatConfigResponseDto {
  @ApiProperty({ description: 'Line between two days' })
  entrySeparator: string;

  @ApiProperty({ description: 'Line between two entries of the same day' })
  sameDaySeparator: string;

  @ApiProperty()
  datePrefix: string;

  @ApiProperty()
  dateSuffix: string;

  @ApiProperty({ example: 'YYYY-MM-DD' })
  dateFormat: string;

  @ApiProperty()
  tagOpenBracket: string;

  @ApiProperty()
  tagCloseBracket: string;

  @ApiProperty()
  tagSeparator: string;

  @ApiProperty({ enum: ['header', 'firstLine'] })
  titlePlacement: 'header' | 'firstLine';
}

export class SaveFormatResponseDto {
  @ApiProperty()
  success: boolean;

  @ApiProperty({ type: FormatConfigResponseDto, description: 'The settings as saved, with defaults filled in' })
  config: FormatConfigResponseDto;
}
