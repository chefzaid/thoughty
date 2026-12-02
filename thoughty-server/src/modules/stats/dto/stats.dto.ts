import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, Matches, Min } from 'class-validator';
import { DiaryGoalProgressDto } from './stats-goal.dto';
import { StatsWritingTimesDto } from './stats-writing-times.dto';
import { StatsRecordsDto } from './stats-records.dto';
import { StatsTopWordsDto } from './stats-top-words.dto';
import { StrictInt } from '@/common/validation';
import { StatsWriterDto } from './stats-writers.dto';

export class ToneMoodAnalysisDto {
  @ApiProperty({ example: 'reflective' })
  dominantMood!: string;

  @ApiProperty({ example: 'candid' })
  dominantTone!: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    example: { reflective: 14, calm: 9, anxious: 4 },
  })
  moodBreakdown!: Record<string, number>;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    example: { candid: 12, analytical: 8, intimate: 7 },
  })
  toneBreakdown!: Record<string, number>;

  @ApiProperty({ example: 27 })
  analyzedEntries!: number;

  @ApiProperty({
    example:
      'Recent thoughts are mostly reflective and calm, with a candid and personal writing tone.',
  })
  summary!: string;
}

export class SubjectAnalysisDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    example: { work: 12, relationships: 8, health: 5 },
  })
  subjectBreakdown!: Record<string, number>;

  @ApiProperty({ example: 27 })
  analyzedEntries!: number;

  @ApiProperty({
    example: 'Recent entries focus mostly on work, relationships, and personal wellbeing.',
  })
  summary!: string;
}

export class PersonalityAnalysisRequestDto {
  @ApiPropertyOptional({ example: 3, minimum: 1 })
  @IsOptional()
  @StrictInt()
  @Min(1)
  diaryId?: number;

  @ApiPropertyOptional({ example: '2025-01-01', format: 'date' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  fromDate?: string;

  @ApiPropertyOptional({ example: '2025-12-31', format: 'date' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  toDate?: string;
}

export class PersonalityTraitDto {
  @ApiProperty({ example: 'Reflective decision-making' })
  label!: string;

  @ApiProperty({ example: 78, minimum: 0, maximum: 100 })
  score!: number;

  @ApiProperty({
    example: 'Planning and reflection vocabulary appears consistently across the selected entries.',
  })
  evidence!: string;
}

export class PersonalityAnalysisDto {
  @ApiProperty({ type: [PersonalityTraitDto] })
  traits!: PersonalityTraitDto[];

  @ApiProperty({
    example: 'The selected writing suggests a reflective, structured approach to daily decisions.',
  })
  summary!: string;

  @ApiProperty({ example: 184 })
  analyzedEntries!: number;

  @ApiProperty({ example: 28412 })
  analyzedWords!: number;

  @ApiProperty({ example: '2024-01-03', format: 'date' })
  fromDate!: string;

  @ApiProperty({ example: '2025-12-19', format: 'date' })
  toDate!: string;
}

export class PersonalityAnalysisResponseDto {
  @ApiProperty({ type: PersonalityAnalysisDto, nullable: true })
  analysis!: PersonalityAnalysisDto | null;
}

export class EntryCorrelationDto {
  @ApiProperty({ example: 42 })
  sourceEntryId!: number;

  @ApiProperty({ example: '2025-06-18', format: 'date' })
  sourceDate!: string;

  @ApiProperty({ example: 1 })
  sourceIndex!: number;

  @ApiProperty({ example: 17 })
  targetEntryId!: number;

  @ApiProperty({ example: '2025-05-02', format: 'date' })
  targetDate!: string;

  @ApiProperty({ example: 2 })
  targetIndex!: number;

  @ApiProperty({ type: [String], example: ['work', 'focus'] })
  sharedTags!: string[];

  @ApiProperty({ example: 82, minimum: 0, maximum: 100 })
  score!: number;
}

export class TagCorrelationDto {
  @ApiProperty({ example: 'work' })
  firstTag!: string;

  @ApiProperty({ example: 'focus' })
  secondTag!: string;

  @ApiProperty({ example: 14 })
  sharedEntries!: number;

  @ApiProperty({ example: 76, minimum: 0, maximum: 100 })
  strength!: number;
}

export class StatsCorrelationsDto {
  @ApiProperty({ example: 120 })
  analyzedEntries!: number;

  @ApiProperty({ type: [EntryCorrelationDto] })
  entryConnections!: EntryCorrelationDto[];

  @ApiProperty({ type: [TagCorrelationDto] })
  tagConnections!: TagCorrelationDto[];
}

export class StatsMoodMonthDto {
  @ApiProperty({ example: '2025-03' })
  month!: string;

  @ApiProperty({ example: 3.8, minimum: 1, maximum: 5, description: 'Average recorded mood that month, to one decimal' })
  average!: number;

  @ApiProperty({ example: 12, description: 'Entries with a recorded mood that month' })
  entries!: number;
}

export class StatsMoodWeekdayDto {
  @ApiProperty({ type: Number, nullable: true, example: 3.6, minimum: 1, maximum: 5 })
  average!: number | null;

  @ApiProperty({ example: 9 })
  entries!: number;
}

export class StatsFeelingDto {
  @ApiProperty({ example: 'calm' })
  feeling!: string;

  @ApiProperty({ example: 14 })
  count!: number;
}

export class StatsMoodTagDto {
  @ApiProperty({ example: 'family' })
  tag!: string;

  @ApiProperty({ example: 6, minimum: 2, description: 'Entries with this tag and a mood in the list’s range' })
  entries!: number;
}

export class StatsMoodDto {
  @ApiProperty({ example: 48, description: 'Entries with a recorded mood' })
  recordedEntries!: number;

  @ApiProperty({ type: Number, nullable: true, example: 3.7, description: 'Average recorded mood from 1 (very low) to 5 (very good)' })
  averageMood!: number | null;

  @ApiProperty({ type: [Number], example: [2, 5, 12, 20, 9], description: 'Entries per mood level, from 1 (very low) to 5 (very good)' })
  levels!: number[];

  @ApiProperty({ type: [StatsMoodMonthDto], description: 'Months with a recorded mood, oldest first' })
  months!: StatsMoodMonthDto[];

  @ApiProperty({ type: [StatsMoodWeekdayDto], description: 'Seven weekdays, Monday first' })
  weekdays!: StatsMoodWeekdayDto[];

  @ApiProperty({ type: [StatsFeelingDto], description: 'The feeling words recorded most often, up to ten' })
  topFeelings!: StatsFeelingDto[];

  @ApiProperty({
    type: [StatsMoodTagDto],
    description: 'The tags on most entries with a good mood (4 or 5), up to five, each on two entries or more; most first, then by name',
  })
  goodMoodTags!: StatsMoodTagDto[];

  @ApiProperty({
    type: [StatsMoodTagDto],
    description: 'The tags on most entries with a low mood (1 or 2), up to five, each on two entries or more; most first, then by name',
  })
  lowMoodTags!: StatsMoodTagDto[];
}

export class StatsResponseDto {
  @ApiProperty({ example: 120 })
  totalThoughts!: number;

  @ApiProperty({ example: 184 })
  averageWordsPerEntry!: number;

  @ApiProperty({ example: 1 })
  averageReadingTimeMinutes!: number;

  @ApiProperty({ example: 18 })
  uniqueTagsCount!: number;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    example: { '2024': 48, '2025': 72 },
  })
  thoughtsPerYear!: Record<string, number>;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    example: { '2025-01': 12, '2025-02': 18 },
  })
  thoughtsPerMonth!: Record<string, number>;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    example: { '2025-02-10': 1, '2025-02-11': 3 },
  })
  thoughtsPerDay!: Record<string, number>;

  @ApiProperty({
    description:
      'Words written on each day of `thoughtsPerDay` (its text split on whitespace, as the other word stats count them), sealed time capsules left out.',
    type: 'object',
    additionalProperties: { type: 'number' },
    example: { '2025-02-10': 240, '2025-02-11': 1240 },
  })
  wordsPerDay!: Record<string, number>;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    example: { work: 22, health: 9 },
  })
  thoughtsPerTag!: Record<string, number>;

  @ApiProperty({
    type: 'object',
    additionalProperties: {
      type: 'object',
      additionalProperties: { type: 'number' },
    },
    example: { '2025': { work: 10, health: 4 } },
  })
  tagsPerYear!: Record<string, Record<string, number>>;

  @ApiProperty({
    type: 'object',
    additionalProperties: {
      type: 'object',
      additionalProperties: { type: 'number' },
    },
    example: { '2025-02': { work: 6, health: 2 } },
  })
  tagsPerMonth!: Record<string, Record<string, number>>;

  @ApiProperty({
    type: ToneMoodAnalysisDto,
    nullable: true,
    required: false,
  })
  toneMoodAnalysis!: ToneMoodAnalysisDto | null;

  @ApiProperty({
    type: SubjectAnalysisDto,
    nullable: true,
    required: false,
  })
  subjectAnalysis!: SubjectAnalysisDto | null;

  @ApiProperty({ type: StatsCorrelationsDto })
  correlations!: StatsCorrelationsDto;

  @ApiProperty({ type: StatsMoodDto, description: 'Recorded moods and feelings, computed without AI' })
  moods!: StatsMoodDto;

  @ApiProperty({
    type: [DiaryGoalProgressDto],
    description: 'Writing goal progress: the diary’s own goal, or every diary’s that has one for all diaries',
  })
  goals!: DiaryGoalProgressDto[];

  @ApiProperty({
    type: StatsWritingTimesDto,
    description: 'The hours and weekdays the writer writes most, in their time zone (`timeZone`)',
  })
  writingTimes!: StatsWritingTimesDto;

  @ApiProperty({
    type: StatsRecordsDto,
    description: 'Personal records, each linking to its entry or day; the times are read in the writer’s time zone (`timeZone`)',
  })
  records!: StatsRecordsDto;

  @ApiProperty({
    type: StatsTopWordsDto,
    description: 'The words used most in this month’s entries, in the writer’s month (`today`), without common English, French and Spanish words',
  })
  topWords!: StatsTopWordsDto;

  @ApiPropertyOptional({
    type: [StatsWriterDto],
    description:
      'Only for a shared diary picked (`diaryId`), whose stats count every member’s entries the reader may reach (never ' +
      'another member’s sealed or locked entry): each writer, most entries first. Goals, streaks and the AI analyses ' +
      'read the reader’s own entries only',
  })
  writers?: StatsWriterDto[];
}
