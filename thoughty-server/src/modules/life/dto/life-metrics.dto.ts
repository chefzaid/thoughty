import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import { StrictBoolean, StrictInt, StrictNumber } from '@/common/validation';
import {
  LIFE_METRIC_DIRECTIONS,
  LIFE_METRIC_ROLLUPS,
  type LifeMetricDirection,
  type LifeMetricRollup,
  type LifeMetricFrequency,
  type LifeMetricType,
} from '@/database/entities';
import { EndsOnResponse, EraIdResponse, LifeDateProperty, LifeEraProperty, StartsOnResponse } from './life-dates';
import { ScoreWeightProperty, ScoreWeightResponse } from './life-dashboards.dto';
import { isSet, optionalText, trim } from './life-text';
import { areaTags, LIFE_AREA_TAG_LIMIT, LIFE_AREA_TAG_MAX_LENGTH, LifeAreaResponseDto, LifeSubAreaResponseDto } from './life-areas.dto';

/**
 * The metric types (ADR 0029), a formula calculated from other metrics (ADR 0031), a metric fed by a log and the
 * journal's mood among them.
 */
export const LIFE_METRIC_API_TYPES = [
  'rating', 'number', 'duration', 'boolean', 'choice', 'frequency', 'trend', 'text', 'counter', 'formula', 'log', 'mood',
] as const satisfies readonly LifeMetricType[];
export type LifeMetricApiType = (typeof LIFE_METRIC_API_TYPES)[number];
/** One value a day, a week (starting on Monday), a month, a quarter or a year. */
export const LIFE_METRIC_API_FREQUENCIES = ['day', 'week', 'month', 'quarter', 'year'] as const satisfies readonly LifeMetricFrequency[];
export type LifeMetricApiFrequency = (typeof LIFE_METRIC_API_FREQUENCIES)[number];
/** The units of time a duration counts in; its values are kept in that unit. */
export const LIFE_DURATION_UNITS = ['minutes', 'hours', 'days', 'weeks', 'months', 'years'] as const;
export type LifeDurationUnit = (typeof LIFE_DURATION_UNITS)[number];
/** A duration counts in hours unless the writer chooses another unit. */
export const DEFAULT_DURATION_UNIT: LifeDurationUnit = 'hours';
/**
 * The fixed scales stored as numbers: yes (1) or no (0); how often, from Never (0) to Many (4); a trend, from `--` (-2)
 * to `++` (2). Their words come from the reader's language, not from the metric.
 */
export const LIFE_FIXED_SCALES = {
  boolean: { min: 0, max: 1 },
  frequency: { min: 0, max: 4 },
  trend: { min: -2, max: 2 },
  // The journal's mood check-in: very low (1) to very good (5)
  mood: { min: 1, max: 5 },
} as const satisfies Partial<Record<LifeMetricApiType, { min: number; max: number }>>;
/** How many options a choice metric offers. */
export const LIFE_CHOICE_OPTIONS = { min: 2, max: 20 } as const;
/** The longest text a text metric holds for a period. */
export const LIFE_TEXT_VALUE_MAX_LENGTH = 500;
/** The longest marker typed beside a value (`3 | breakup`, ADR 0029 › Markers typed in a cell). */
export const LIFE_MARKER_MAX_LENGTH = 100;
/** How many metrics one area can hold, archived ones included. */
export const LIFE_METRIC_LIMIT = 100;
export const LIFE_METRIC_NAME_MAX_LENGTH = 80;
export const LIFE_METRIC_HELP_MAX_LENGTH = 500;
export const LIFE_METRIC_UNIT_MAX_LENGTH = 20;
export const LIFE_METRIC_LABEL_MAX_LENGTH = 40;
/** The longest formula a formula metric keeps, its references by id (ADR 0031). */
export const LIFE_METRIC_FORMULA_MAX_LENGTH = 1000;
/** How many tags, people and groups of people a counter counts the entries of, at most. */
export const LIFE_COUNTER_LIMITS = { tags: LIFE_AREA_TAG_LIMIT, people: 20, groups: 5 } as const;
/** As long as a group of people's name can be. */
export const LIFE_COUNTER_GROUP_MAX_LENGTH = 40;
/** A rating's scale when none is given: 1 to 5. */
export const DEFAULT_RATING_SCALE = { min: 1, max: 5 } as const;
/** The widest rating scale, 0 to 100 for instance: one label at most for each of its values. */
export const MAX_RATING_SCALE_SPAN = 100;
/** The largest number a value or a bound may be, either side of zero. */
export const LIFE_NUMBER_LIMIT = 1_000_000_000_000;
/** The days of the week a typical week plans a metric on, as ISO numbers them: 1 for Monday to 7 for Sunday. */
export const LIFE_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

export class LifeMetricLabelDto {
  @ApiProperty({ example: 5, description: 'A value of the rating’s scale, or a choice option’s key (a whole number from 1, kept when the option is renamed)' })
  @StrictInt()
  value!: number;

  @ApiProperty({ example: 'Excellent', minLength: 1, maxLength: LIFE_METRIC_LABEL_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_METRIC_LABEL_MAX_LENGTH)
  label!: string;
}

const bound = (description: string) =>
  ApiProperty({ type: Number, format: 'double', nullable: true, required: false, example: 1, description });

export class CreateLifeMetricDto {
  @ApiProperty({ example: 'Happiness', minLength: 1, maxLength: LIFE_METRIC_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_METRIC_NAME_MAX_LENGTH)
  name!: string;

  @ApiProperty({ enum: LIFE_METRIC_API_TYPES, example: 'rating' })
  @IsIn(LIFE_METRIC_API_TYPES)
  type!: LifeMetricApiType;

  @ApiProperty({ enum: LIFE_METRIC_API_FREQUENCIES, example: 'month' })
  @IsIn(LIFE_METRIC_API_FREQUENCIES)
  frequency!: LifeMetricApiFrequency;

  @ApiProperty({ type: Number, nullable: true, required: false, example: 7, description: 'The area’s sub-area it is grouped under; null for none' })
  @IsOptional()
  @ValidateIf(isSet)
  @StrictInt()
  subAreaId?: number | null;

  @ApiProperty({ type: String, nullable: true, required: false, example: '5 = a great month', maxLength: LIFE_METRIC_HELP_MAX_LENGTH })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_METRIC_HELP_MAX_LENGTH)
  helpText?: string | null;

  @ApiProperty({ enum: LIFE_METRIC_DIRECTIONS, required: false, example: 'higher', description: 'Whether a higher value is better (`higher`, the default), worse (`lower`) or neither' })
  @IsOptional()
  @IsIn(LIFE_METRIC_DIRECTIONS)
  direction?: LifeMetricDirection;

  @bound('The lowest value: a rating’s scale starts there (1 when left out), whole; a number’s or a duration’s is optional; the other types have a fixed scale or none')
  @IsOptional()
  @ValidateIf(isSet)
  @StrictNumber()
  @Min(-LIFE_NUMBER_LIMIT)
  @Max(LIFE_NUMBER_LIMIT)
  minValue?: number | null;

  @bound('The highest value: a rating’s scale ends there (5 when left out), whole; a number’s or a duration’s is optional')
  @IsOptional()
  @ValidateIf(isSet)
  @StrictNumber()
  @Min(-LIFE_NUMBER_LIMIT)
  @Max(LIFE_NUMBER_LIMIT)
  maxValue?: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    required: false,
    example: 0.5,
    description: 'A rating’s step, the gap between two values of its scale (0.5 for 1 to 10 by halves), going from its lowest value to its highest in 100 steps at most; null or 1 for whole steps. Only a rating has one',
  })
  @IsOptional()
  @ValidateIf(isSet)
  @StrictNumber()
  @Min(0.0001)
  @Max(LIFE_NUMBER_LIMIT)
  step?: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    example: 'kg',
    maxLength: LIFE_METRIC_UNIT_MAX_LENGTH,
    description: `A number’s unit; a duration’s unit of time (${LIFE_DURATION_UNITS.join(', ')}; hours when left out); the other types have none`,
  })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_METRIC_UNIT_MAX_LENGTH)
  unit?: string | null;

  @ApiProperty({
    type: [LifeMetricLabelDto],
    required: false,
    description: `A rating’s words for some values of its scale, one each; a choice’s options (${LIFE_CHOICE_OPTIONS.min} to ${LIFE_CHOICE_OPTIONS.max}), each with its own key; the other types have none`,
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_RATING_SCALE_SPAN + 1)
  @ValidateNested({ each: true })
  @Type(() => LifeMetricLabelDto)
  labels?: LifeMetricLabelDto[];

  @ApiProperty({
    type: Number,
    nullable: true,
    required: false,
    example: 2,
    description: 'A rating only: the writer’s scale preset it takes its range and words from (its own range and words are then left aside); null for a scale of its own',
  })
  @IsOptional()
  @ValidateIf(isSet)
  @StrictInt()
  scaleId?: number | null;

  @LifeDateProperty('The first day the metric is tracked; null for no start. Its periods before it are not missing')
  startsOn?: string | null;

  @LifeDateProperty('The last day the metric is tracked; null while it goes on')
  endsOn?: string | null;

  @LifeEraProperty()
  eraId?: number | null;

  @ApiProperty({ required: false, example: true, description: 'Whether the periodic check-in asks for it (true unless turned off; never for a counter)' })
  @IsOptional()
  @StrictBoolean()
  checkIn?: boolean;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['friends'],
    maxItems: LIFE_COUNTER_LIMITS.tags,
    description: 'A counter only: it counts the entries carrying one of these tags, as the journal writes them (trimmed, each once)',
  })
  @IsOptional()
  @Transform(areaTags)
  @IsArray()
  @ArrayMaxSize(LIFE_COUNTER_LIMITS.tags)
  @IsString({ each: true })
  @MaxLength(LIFE_AREA_TAG_MAX_LENGTH, { each: true })
  counterTags?: string[];

  @ApiProperty({
    type: [Number],
    required: false,
    example: [4],
    maxItems: LIFE_COUNTER_LIMITS.people,
    description: 'A counter only: it counts the entries mentioning one of these people of yours',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(LIFE_COUNTER_LIMITS.people)
  @StrictInt({ each: true })
  @Min(1, { each: true })
  counterPersonIds?: number[];

  @ApiProperty({
    type: [String],
    required: false,
    example: ['Family'],
    maxItems: LIFE_COUNTER_LIMITS.groups,
    description: 'A counter only: it counts the entries mentioning someone in one of these groups of your people (ignoring case)',
  })
  @IsOptional()
  @Transform(areaTags)
  @IsArray()
  @ArrayMaxSize(LIFE_COUNTER_LIMITS.groups)
  @IsString({ each: true })
  @MaxLength(LIFE_COUNTER_GROUP_MAX_LENGTH, { each: true })
  counterGroups?: string[];

  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    example: 'ratio({14}, {12}) * 100',
    maxLength: LIFE_METRIC_FORMULA_MAX_LENGTH,
    description: 'A formula only (ADR 0031): how it is calculated from the area’s other metrics, each named by its id in braces (`{12}`), '
      + 'with numbers, + - * / and parentheses, and sum, average, min, max, count, last, ratio, change, previous, running, round and abs',
  })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_METRIC_FORMULA_MAX_LENGTH)
  formula?: string | null;

  @ApiProperty({
    enum: LIFE_METRIC_ROLLUPS,
    nullable: true,
    required: false,
    example: 'average',
    description: 'A daily or weekly metric holding numbers only: how its values roll up into each month and year (their average, sum, lowest, '
      + 'highest, latest, or how many periods hold one), which a formula then reads bare; null for none',
  })
  @IsOptional()
  @ValidateIf(isSet)
  @IsIn(LIFE_METRIC_ROLLUPS)
  rollup?: LifeMetricRollup | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    required: false,
    example: 4,
    description: 'A log metric only (and needed for one): the log, in any of your areas, whose items done or under way feed it, by the day each began',
  })
  @IsOptional()
  @ValidateIf(isSet)
  @StrictInt()
  logId?: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    required: false,
    example: 9,
    description: 'A log metric only: the number or amount field of its log summed in each period; null to count the items',
  })
  @IsOptional()
  @ValidateIf(isSet)
  @StrictInt()
  logFieldId?: number | null;

  @ApiProperty({
    type: Number,
    format: 'double',
    nullable: true,
    required: false,
    example: 4,
    description: 'The value each period aims for: at least it when higher is better, at most it when lower is; one the metric takes. '
      + 'Not for yes or no, a choice, a text, or a metric where neither way is better; null for none',
  })
  @IsOptional()
  @ValidateIf(isSet)
  @StrictNumber()
  @Min(-LIFE_NUMBER_LIMIT)
  @Max(LIFE_NUMBER_LIMIT)
  target?: number | null;

  @ApiProperty({ required: false, example: false, description: 'A daily or weekly yes or no only: whether it is a habit, checked off on the goals page with its streak' })
  @IsOptional()
  @StrictBoolean()
  habit?: boolean;

  @ApiProperty({
    type: [Number],
    required: false,
    example: [1, 3, 5],
    description: 'The days of the week your typical week plans it on (1 for Monday to 7 for Sunday): a daily yes or no, '
      + 'or a number, counter, log or formula metric counting days, tracked weekly or less often; empty for none',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(LIFE_WEEKDAYS.length)
  @StrictInt({ each: true })
  @IsIn(LIFE_WEEKDAYS, { each: true })
  plannedDays?: number[];

  @ScoreWeightProperty('How much it counts in its area’s score, from 0 (left out) to 10; 1 unless you say otherwise. Only a metric on a scale with a better way has a score')
  scoreWeight?: number;
}

/**
 * The fields to change, and whether the metric is archived. A change that would read its values differently (its
 * type, its frequency, or a range that leaves a value out) is refused while it has values (ADR 0029).
 */
export class UpdateLifeMetricDto extends PartialType(CreateLifeMetricDto) {
  @ApiProperty({ required: false, description: 'True archives the metric (its values are kept), false tracks it again' })
  @IsOptional()
  @StrictBoolean()
  archived?: boolean;
}

/**
 * A metric redefined as a new one that succeeds it (ADR 0029 › Versioning): the new definition, and the first day it
 * applies. The metric it succeeds is archived with its values and ends the day before.
 */
export class SucceedLifeMetricDto extends OmitType(CreateLifeMetricDto, ['startsOn', 'eraId'] as const) {
  @LifeDateProperty('The first day the new definition applies; the metric it succeeds ends the day before', true)
  startsOn!: string;
}

export class LifeMetricResponseDto {
  @ApiProperty({ example: 12 })
  id!: number;

  @ApiProperty({ example: 3 })
  areaId!: number;

  @ApiProperty({ type: Number, nullable: true, example: 7 })
  subAreaId!: number | null;

  @ApiProperty({ example: 'Happiness' })
  name!: string;

  @ApiProperty({ type: String, nullable: true, example: '5 = a great month' })
  helpText!: string | null;

  @ApiProperty({ enum: LIFE_METRIC_API_TYPES, example: 'rating' })
  type!: LifeMetricApiType;

  @ApiProperty({ enum: LIFE_METRIC_API_FREQUENCIES, example: 'month' })
  frequency!: LifeMetricApiFrequency;

  @ApiProperty({ enum: LIFE_METRIC_DIRECTIONS, example: 'higher' })
  direction!: LifeMetricDirection;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: 1 })
  minValue!: number | null;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: 5 })
  maxValue!: number | null;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: null, description: 'A rating’s step when it is not 1 (0.5 for halves); null for whole steps' })
  step!: number | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  unit!: string | null;

  @ApiProperty({ type: [LifeMetricLabelDto], description: 'A rating’s words or a choice’s options, by value' })
  labels!: LifeMetricLabelDto[];

  @ApiProperty({ type: Number, nullable: true, example: null, description: 'The scale preset a rating takes its range and words from' })
  scaleId!: number | null;

  @StartsOnResponse()
  startsOn!: string | null;

  @EndsOnResponse()
  endsOn!: string | null;

  @EraIdResponse()
  eraId!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: null, description: 'The metric it succeeds, archived with its own definition and values' })
  replacesMetricId!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: null, description: 'The metric that succeeds it, if it was redefined' })
  replacedByMetricId!: number | null;

  @ApiProperty({ example: 0, description: 'Its place in the area, from 0' })
  position!: number;

  @ApiProperty({ example: true, description: 'Whether the periodic check-in asks for it' })
  checkIn!: boolean;

  @ApiProperty({ type: [String], example: [], description: 'A counter’s tags; empty for the other types' })
  counterTags!: string[];

  @ApiProperty({ type: [Number], example: [], description: 'A counter’s people; empty for the other types' })
  counterPersonIds!: number[];

  @ApiProperty({ type: [String], example: [], description: 'A counter’s groups of people; empty for the other types' })
  counterGroups!: string[];

  @ApiProperty({ type: String, nullable: true, example: null, description: 'A formula’s formula, its references by id (`{12}`); null for the other types' })
  formula!: string | null;

  @ApiProperty({ enum: LIFE_METRIC_ROLLUPS, nullable: true, example: null, description: 'How a daily or weekly metric rolls up into months and years; null for none' })
  rollup!: LifeMetricRollup | null;

  @ApiProperty({ type: Number, nullable: true, example: null, description: 'A log metric’s log; null for the other types' })
  logId!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: null, description: 'The field a log metric sums; null when it counts the items, and for the other types' })
  logFieldId!: number | null;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: null, description: 'The value each period aims for, read with its direction; null for none' })
  target!: number | null;

  @ApiProperty({ example: false, description: 'Whether a daily or weekly yes or no is a habit' })
  habit!: boolean;

  @ApiProperty({ type: [Number], example: [], description: 'The days of the week the typical week plans it on (1 for Monday to 7 for Sunday)' })
  plannedDays!: number[];

  @ScoreWeightResponse('How much it counts in its area’s score, from 0 (left out) to 10')
  scoreWeight!: number;

  @ApiProperty({ example: false })
  archived!: boolean;

  @ApiProperty({ example: 24, description: 'How many periods hold a value (a number or not applicable)' })
  valueCount!: number;
}

export class LifeMetricSuccessionResponseDto {
  @ApiProperty({ type: LifeMetricResponseDto, description: 'The metric succeeded, now archived and ending the day before its successor starts' })
  predecessor!: LifeMetricResponseDto;

  @ApiProperty({ type: LifeMetricResponseDto, description: 'The new metric, in the place of the one it succeeds' })
  successor!: LifeMetricResponseDto;
}

export class LifeAreaLimitsDto {
  @ApiProperty({ example: 20 })
  subAreas!: number;

  @ApiProperty({ example: LIFE_METRIC_LIMIT })
  metrics!: number;
}

export class LifeAreaDetailResponseDto {
  @ApiProperty({ type: LifeAreaResponseDto })
  area!: LifeAreaResponseDto;

  @ApiProperty({ type: [LifeSubAreaResponseDto], description: 'In their order' })
  subAreas!: LifeSubAreaResponseDto[];

  @ApiProperty({ type: [LifeMetricResponseDto], description: 'In the writer’s order, archived metrics included' })
  metrics!: LifeMetricResponseDto[];

  @ApiProperty({ type: LifeAreaLimitsDto })
  limits!: LifeAreaLimitsDto;
}
