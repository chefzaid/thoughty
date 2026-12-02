// Response bodies of the entries API.
import { ApiProperty, ApiPropertyOptional, getSchemaPath } from '@nestjs/swagger';
import { MAX_MOOD, MIN_MOOD } from '@/common/utils/entry-mood.util';
import { EntryLocationResponseDto } from './entry-location.dto';
import { PersonDateDto } from '@/modules/people/dto/person.dto';
import { PersonReachOutHighlightDto } from '@/modules/people/dto/person-reach-out.dto';

/** Who wrote an entry of a shared diary (ADR 0026). */
export class EntryAuthorDto {
  @ApiProperty({ type: Number, nullable: true, example: 2, description: 'Null for a member who left and whose account is gone' })
  id: number | null;

  @ApiProperty({ type: String, nullable: true, example: 'maya' })
  username: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  avatarUrl: string | null;

  @ApiProperty({ example: false, description: 'Whether you wrote it' })
  you: boolean;

  @ApiProperty({ example: false, description: 'Whether a co-writer who has since left the diary wrote it; the entry is then its owner’s' })
  formerMember: boolean;
}

export class EntryResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  user_id: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  diary_id: number | null;

  @ApiProperty()
  date: string;

  @ApiProperty()
  index: number;

  @ApiProperty({ type: String, nullable: true, example: 'Morning walk by the river' })
  title: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'Time of day (HH:MM), or null', example: '08:30' })
  time_of_day: string | null;

  @ApiProperty({ type: Number, nullable: true, minimum: MIN_MOOD, maximum: MAX_MOOD, description: 'Recorded mood from 1 (very low) to 5 (very good), or null', example: 4 })
  mood: number | null;

  @ApiProperty({ type: [String], description: 'Feeling words recorded with the mood', example: ['calm', 'grateful'] })
  feelings: string[];

  @ApiProperty({
    type: EntryLocationResponseDto,
    nullable: true,
    description: 'The place the entry was written, or null. Only the writer sees it; a sealed or withheld entry leaves it out.',
  })
  location: EntryLocationResponseDto | null;

  @ApiProperty({ type: [String] })
  tags: string[];

  @ApiProperty()
  content: string;

  @ApiProperty({ enum: ['plain', 'markdown'] })
  format: 'plain' | 'markdown';

  @ApiProperty({ enum: ['private', 'public', 'selected'] })
  visibility: 'public' | 'private' | 'selected';

  @ApiProperty()
  is_favorite: boolean;

  @ApiProperty()
  is_archived: boolean;

  @ApiProperty()
  is_pinned: boolean;

  @ApiPropertyOptional()
  diary_name?: string;

  @ApiPropertyOptional()
  diary_icon?: string;

  @ApiPropertyOptional()
  diary_color?: string;

  @ApiPropertyOptional({ type: () => [AttachmentResponseDto] })
  attachments?: AttachmentResponseDto[];

  @ApiProperty()
  created_at: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description:
      'While the entry is a sealed time capsule, when it opens; null otherwise. A sealed entry comes with ' +
      'an empty text and no title, tags, mood, feelings or attachments.',
    example: null,
  })
  sealed_until: Date | null;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description:
      'The writer\'s own day (YYYY-MM-DD) on which they asked to reread the entry; null without a reminder. ' +
      'From that day Highlights shows it until they mark it done.',
    example: null,
  })
  reread_on: string | null;

  @ApiProperty({ description: 'Whether the writer locked this entry behind their PIN', example: false })
  is_locked: boolean;

  @ApiProperty({ description: 'Whether the entry\'s diary is locked behind the writer\'s PIN, which locks the entry too', example: false })
  diary_locked: boolean;

  @ApiProperty({
    description:
      'Whether the entry is locked and this request carries no unlock: its text is then empty and its tags, ' +
      'mood, feelings and attachments are left out; its date, title, diary and flags stay.',
    example: false,
  })
  withheld: boolean;

  @ApiPropertyOptional({
    type: [String],
    description:
      'With a search: the words and phrases of this entry\'s title and text that match it, as written, ' +
      'longest first, for highlighting. Empty when only a tag matched.',
    example: ['morning run', 'swimming'],
  })
  search_matches?: string[];

  @ApiPropertyOptional({
    type: EntryAuthorDto,
    description:
      'In a shared diary\'s list, and for an entry a co-writer left behind: who wrote it. Another member\'s entry ' +
      'leaves out its place and reread day, which are its writer\'s own.',
  })
  author?: EntryAuthorDto;

  @ApiPropertyOptional({
    type: [Number],
    description:
      'On the reader\'s own entry, where the list reads it: the other diaries it is shown in besides its home ' +
      '`diary_id` (ADR 0027). Never on another member\'s entry.',
    example: [4, 7],
  })
  also_in?: number[];

  @ApiPropertyOptional({
    description:
      'Another member\'s entry the reader reaches only because its writer shows it in a diary shared with them ' +
      '(ADR 0027): `diary_id` names that shared diary, never the entry\'s home, and the reader only reads it.',
    example: true,
  })
  linked?: boolean;
}

export class EntryHighlightsDateDto {
  @ApiProperty({ example: '01' })
  month: string;

  @ApiProperty({ example: '15' })
  day: string;

  @ApiProperty({ example: 2026 })
  year: number;
}

export class EntryHighlightsResponseDto {
  @ApiProperty({ type: EntryResponseDto, nullable: true, description: 'A random entry, or null when there is none' })
  randomEntry: EntryResponseDto | null;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'array', items: { $ref: getSchemaPath(EntryResponseDto) } },
    description: 'Entries written on this day in earlier years, keyed by how many years ago',
    example: { 1: [] },
  })
  onThisDay: Record<number, EntryResponseDto[]>;

  @ApiProperty({ type: EntryHighlightsDateDto })
  currentDate: EntryHighlightsDateDto;

  @ApiProperty({
    type: () => [OpenedTimeCapsuleDto],
    description: 'Time capsules opened in the last seven days, newest first',
  })
  openedCapsules: OpenedTimeCapsuleDto[];

  @ApiProperty({
    type: () => [EntryResponseDto],
    description:
      'Entries the writer asked to reread on or before their day (`today`), longest waiting first, up to 10; ' +
      'each stays until marked done',
  })
  rereadReminders: EntryResponseDto[];

  @ApiProperty({
    type: () => [PersonDateHighlightDto],
    description:
      'People whose birthday or anniversary is on the writer’s day (`today`), by name, once for each of their dates on it; ' +
      'a 29 February date comes on 28 February in a year without a 29th',
  })
  personDates: PersonDateHighlightDto[];

  @ApiProperty({
    type: () => [PersonReachOutHighlightDto],
    description:
      'People with a reach-out reminder that is due on the writer’s day (`today`): at least as many days as it asks since ' +
      'the later of their last contact and the newest entry that mentions them, or neither on record; the longest out of ' +
      'touch first, up to 10. Each stays until the writer records a contact or writes an entry that mentions them.',
  })
  reachOuts: PersonReachOutHighlightDto[];
}

export class PersonDateHighlightDto {
  @ApiProperty({ example: 12 })
  id: number;

  @ApiProperty({ example: 'Marie' })
  name: string;

  @ApiProperty({ type: () => PersonDateDto })
  date: PersonDateDto;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 34,
    description: 'The age the birthday marks, or the years since the anniversary, on the writer’s day; null without the year',
  })
  years: number | null;

  @ApiProperty({
    example: 8,
    minimum: 0,
    description: 'Entries in every diary that mention the person, leaving out the recycle bin and sealed time capsules',
  })
  entryCount: number;

  @ApiProperty({ type: () => EntryResponseDto, nullable: true, description: 'The newest of those entries; null when there is none' })
  latestEntry: EntryResponseDto | null;
}

export class OpenedTimeCapsuleDto {
  @ApiProperty({ type: EntryResponseDto })
  entry: EntryResponseDto;

  @ApiProperty({ description: 'When the writer sealed it' })
  sealed_at: Date;

  @ApiProperty({ description: 'When it opened' })
  opened_at: Date;

  @ApiProperty({ description: 'Whether the writer opened it before its date', example: false })
  opened_early: boolean;
}

export class EntriesListResponseDto {
  @ApiProperty({ type: [EntryResponseDto] })
  entries: EntryResponseDto[];

  @ApiProperty({ description: 'Entries the filters match, in every batch', example: 340 })
  total: number;

  @ApiProperty({ description: 'Entries listed before this batch, so its first entry is number `offset + 1`', example: 40 })
  offset: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `after` for the batch that follows; null when this batch ends the list',
    example: '1_2026-10-21__1_42',
  })
  nextCursor: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `before` for the batch that comes before; null when this batch starts the list',
    example: '1_2026-10-25_08:30_2_57',
  })
  prevCursor: string | null;

  @ApiProperty({ type: [String] })
  allTags: string[];
}

export class EntryBacklinkDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  date: string;

  @ApiProperty()
  index: number;

  @ApiProperty({ type: String, nullable: true, example: 'Morning walk by the river' })
  title: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'Time of day (HH:MM), or null', example: '08:30' })
  time_of_day: string | null;

  @ApiProperty({ type: [String] })
  tags: string[];

  @ApiProperty()
  content: string;

  @ApiProperty({ enum: ['plain', 'markdown'] })
  format: 'plain' | 'markdown';

  @ApiProperty({ enum: ['private', 'public', 'selected'] })
  visibility: 'public' | 'private' | 'selected';

  @ApiProperty()
  is_favorite: boolean;

  @ApiProperty()
  is_archived: boolean;

  @ApiProperty()
  is_pinned: boolean;

  @ApiPropertyOptional()
  diary_name?: string;

  @ApiPropertyOptional()
  diary_icon?: string;

  @ApiPropertyOptional()
  diary_color?: string;

  @ApiPropertyOptional({
    type: EntryAuthorDto,
    description: 'Who wrote it, for an entry of a diary shared with you (ADR 0026); its links are read as theirs',
  })
  author?: EntryAuthorDto;
}

export class EntryBacklinksResponseDto {
  @ApiProperty({ type: [EntryBacklinkDto] })
  backlinks: EntryBacklinkDto[];
}

export class AttachmentResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  original_filename: string;

  @ApiProperty()
  stored_filename: string;

  @ApiProperty()
  mimetype: string;

  @ApiProperty()
  size: number;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: "A video's poster frame, served by `GET /api/attachments/file/{filename}` like the video",
  })
  poster_filename?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  transcript?: string | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  transcribed_at?: Date | null;
}

export class EntryDatesResponseDto {
  @ApiProperty({ type: [String] })
  dates: string[];
}

export class FirstEntryResponseDto {
  @ApiProperty()
  found: boolean;

  @ApiPropertyOptional()
  entryId?: number;

  @ApiProperty({ type: [Number] })
  years: number[];

  @ApiProperty({ type: [String] })
  months: string[];
}

export class EntryLookupResponseDto {
  @ApiProperty()
  found: boolean;

  @ApiPropertyOptional({ type: EntryResponseDto })
  entry?: EntryResponseDto;

  @ApiPropertyOptional()
  entryId?: number;

  @ApiPropertyOptional()
  error?: string;
}

export class CreateEntryResponseDto {
  @ApiProperty()
  success: boolean;

  @ApiProperty()
  entryId: number;
}

export class EntryMutationResponseDto {
  @ApiProperty()
  success: boolean;

  @ApiProperty({ type: EntryResponseDto })
  entry: EntryResponseDto;
}

export class CountedMutationResponseDto {
  @ApiProperty()
  success: boolean;

  @ApiProperty()
  affectedCount: number;
}

export class DeleteAllResponseDto {
  @ApiProperty()
  success: boolean;

  @ApiProperty()
  deletedCount: number;
}
