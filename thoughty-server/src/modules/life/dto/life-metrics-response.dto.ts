import { ApiProperty } from '@nestjs/swagger';
import {
  LIFE_METRIC_DIRECTIONS,
  LIFE_METRIC_ROLLUPS,
  type LifeMetricDirection,
  type LifeMetricRollup,
} from '@/database/entities';
import { EndsOnResponse, EraIdResponse, StartsOnResponse } from './life-dates';
import { ScoreWeightResponse } from './life-dashboards.dto';
import { LifeAreaResponseDto, LifeSubAreaResponseDto } from './life-areas.dto';
import {
  LIFE_METRIC_API_FREQUENCIES,
  LIFE_METRIC_API_TYPES,
  LIFE_METRIC_LIMIT,
  LifeMetricLabelDto,
  type LifeMetricApiFrequency,
  type LifeMetricApiType,
} from './life-metrics.dto';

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

  @ApiProperty({ type: Number, nullable: true, example: null, description: 'Optional choice or yes/no field of the log used to filter fed items; null for all items' })
  logFilterFieldId!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: null, description: 'Option key (or 0/1) matched on logFilterFieldId; null for all items' })
  logFilterValue!: number | null;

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
