import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { AI_TASKS, type AiTask } from '../ai-tasks';

export class SaveOpenRouterCredentialDto {
  @ApiProperty({
    description: 'Write-only OpenRouter API key',
    example: 'sk-or-v1-example-key-value',
    minLength: 20,
    maxLength: 256,
    writeOnly: true,
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(20)
  @MaxLength(256)
  @Matches(/^sk-or-v1-[A-Za-z0-9_-]+$/, { message: 'API key must be a valid OpenRouter key' })
  apiKey!: string;
}

export class OpenRouterCredentialStatusDto {
  @ApiProperty() hasPersonalKey!: boolean;
  @ApiProperty({ type: String, nullable: true, example: '...0b855d' }) keyHint!: string | null;
  @ApiProperty({ enum: ['personal', 'server', 'none'] }) source!: 'personal' | 'server' | 'none';
  @ApiProperty({ description: 'Whether AI requests can be made for the writer: a key, and AI not turned off for them' })
  aiAvailable!: boolean;
  @ApiProperty({ description: 'An admin turned AI off for the writer: every AI request is refused (`AI_ACCESS_DISABLED`)' })
  accessDisabled!: boolean;
}

export class OpenRouterProviderUsageDto {
  @ApiProperty({ type: String, nullable: true }) label!: string | null;
  @ApiProperty() usage!: number;
  @ApiProperty() usageDaily!: number;
  @ApiProperty() usageWeekly!: number;
  @ApiProperty() usageMonthly!: number;
  @ApiProperty({ type: Number, nullable: true }) limit!: number | null;
  @ApiProperty({ type: Number, nullable: true }) limitRemaining!: number | null;
  @ApiProperty({ nullable: true, enum: ['daily', 'weekly', 'monthly'] })
  limitReset!: 'daily' | 'weekly' | 'monthly' | null;
  @ApiProperty({ type: String, nullable: true }) expiresAt!: string | null;
}

/** One task's share of the writer's usage with their own key. */
export class ThoughtyAiTaskUsageDto {
  @ApiProperty({
    enum: AI_TASKS,
    nullable: true,
    example: 'chat',
    description: 'The AI task that made the calls; null for calls recorded before the task was',
  })
  task!: AiTask | null;

  @ApiProperty() requests!: number;
  @ApiProperty() totalTokens!: number;
  @ApiProperty() cost!: number;
}

export class ThoughtyAiUsageDto {
  @ApiProperty() promptTokens!: number;
  @ApiProperty() completionTokens!: number;
  @ApiProperty() reasoningTokens!: number;
  @ApiProperty() totalTokens!: number;
  @ApiProperty() cost!: number;
  @ApiProperty() requests!: number;
  @ApiProperty() periodDays!: number;

  @ApiProperty({ type: [ThoughtyAiTaskUsageDto], description: 'Per task, the most tokens first; the calls recorded before the task was, last' })
  byTask!: ThoughtyAiTaskUsageDto[];
}

export class OpenRouterUsageDashboardDto {
  @ApiProperty({ type: OpenRouterProviderUsageDto }) provider!: OpenRouterProviderUsageDto;
  @ApiProperty({ type: ThoughtyAiUsageDto }) thoughty!: ThoughtyAiUsageDto;
}
