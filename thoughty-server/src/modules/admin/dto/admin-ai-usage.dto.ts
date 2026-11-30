import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { StrictInt } from '@/common/validation';
import { AI_TASKS, type AiTask } from '@/modules/ai/ai-tasks';

/** The periods the usage report covers, in days. */
export const AI_USAGE_PERIODS = [7, 30, 90] as const;
export type AiUsagePeriod = (typeof AI_USAGE_PERIODS)[number];

export class AdminAiUsageQueryDto {
  @ApiPropertyOptional({ enum: AI_USAGE_PERIODS, default: 30, description: 'The last 7, 30 or 90 days' })
  @IsOptional()
  @StrictInt()
  @IsIn(AI_USAGE_PERIODS)
  days?: AiUsagePeriod;
}

/** What the usage rows record of AI calls: how many, their tokens, and the cost the provider reported. */
export class AiUsageTotalsDto {
  @ApiProperty({ example: 120, description: 'AI calls the provider answered with usage' })
  requests!: number;

  @ApiProperty({ example: 84000 })
  promptTokens!: number;

  @ApiProperty({ example: 12000 })
  completionTokens!: number;

  @ApiProperty({ example: 0 })
  reasoningTokens!: number;

  @ApiProperty({ example: 96000 })
  totalTokens!: number;

  @ApiProperty({ example: 0.0412, description: 'In US dollars, as the provider reported it (0 when it reported none)' })
  cost!: number;
}

export class AiUsageByModelDto extends AiUsageTotalsDto {
  @ApiProperty({ example: 'openai/gpt-4o-mini', description: 'The model the provider answered with' })
  model!: string;
}

export class AiUsageByTaskDto extends AiUsageTotalsDto {
  @ApiProperty({
    enum: AI_TASKS,
    nullable: true,
    example: 'chat',
    description: 'The AI task that made the calls; null for calls recorded before the task was',
  })
  task!: AiTask | null;
}

export class AiUsageByKeyDto extends AiUsageTotalsDto {
  @ApiProperty({ enum: ['server', 'personal'], example: 'server', description: 'The deployment’s key, or the writers’ own' })
  key!: 'server' | 'personal';
}

/** A writer among those who used AI most: by name and id only, never anything they wrote. */
export class AiUsageWriterDto {
  @ApiProperty({ example: 7 })
  id!: number;

  @ApiProperty({ example: 'maya' })
  username!: string;

  @ApiProperty({ example: false, description: 'Whether an admin turned AI off for them' })
  aiDisabled!: boolean;

  @ApiProperty({ example: 40 })
  requests!: number;

  @ApiProperty({ example: 32000 })
  totalTokens!: number;

  @ApiProperty({ example: 0.0128 })
  cost!: number;
}

export class AdminAiUsageResponseDto {
  @ApiProperty({ enum: AI_USAGE_PERIODS, example: 30 })
  days!: AiUsagePeriod;

  @ApiProperty({ example: '2026-10-31T09:00:00.000Z', description: 'The start of the period' })
  since!: string;

  @ApiProperty({ type: AiUsageTotalsDto })
  totals!: AiUsageTotalsDto;

  @ApiProperty({ type: [AiUsageByModelDto], description: 'Per model, the most tokens first' })
  byModel!: AiUsageByModelDto[];

  @ApiProperty({
    type: [AiUsageByTaskDto],
    description: 'Per task, the most tokens first; the calls recorded before the task was last, as task null',
  })
  byTask!: AiUsageByTaskDto[];

  @ApiProperty({ type: [AiUsageByKeyDto], description: 'Per key: the deployment’s, and writers’ own' })
  byKey!: AiUsageByKeyDto[];

  @ApiProperty({ type: [AiUsageWriterDto], description: 'The 20 writers who used the most tokens (accounts being deleted left out)' })
  topWriters!: AiUsageWriterDto[];
}
