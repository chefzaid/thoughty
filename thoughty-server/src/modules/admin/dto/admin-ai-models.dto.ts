import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsString, Matches, MaxLength } from 'class-validator';
import { AI_MODEL_ID_MAX_LENGTH, AI_MODEL_ID_PATTERN, AI_TASKS, type AiTask } from '@/modules/ai/ai-tasks';

/** Where the model in effect for a task comes from. */
export const AI_MODEL_SOURCES = ['override', 'environment', 'default'] as const;
export type AiModelSource = (typeof AI_MODEL_SOURCES)[number];

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** An admin's override of a task's model. */
export class AiModelOverrideDto {
  @ApiProperty({ example: 'anthropic/claude-3.5-haiku' })
  model!: string;

  @ApiProperty({ example: '2026-11-30T09:00:00.000Z' })
  updatedAt!: string;

  @ApiProperty({ type: String, nullable: true, example: 'owner', description: 'The admin who set it; null once their account is gone' })
  updatedBy!: string | null;
}

/** One AI task: the model it runs with for a writer who chose none, and where that comes from. */
export class AiTaskModelDto {
  @ApiProperty({ enum: AI_TASKS, example: 'chat' })
  task!: AiTask;

  @ApiProperty({ example: 'anthropic/claude-3.5-haiku', description: 'The model in effect for writers who chose none' })
  model!: string;

  @ApiProperty({
    enum: AI_MODEL_SOURCES,
    example: 'override',
    description: 'An admin override, the environment variable, or the built-in model when the variable is not set',
  })
  source!: AiModelSource;

  @ApiProperty({ example: 'openai/gpt-4o-mini', description: 'The model without an override' })
  environmentModel!: string;

  @ApiProperty({ type: String, nullable: true, example: 'OPENROUTER_TAG_MODEL', description: 'The variable it is read from; null for the built-in model' })
  environmentVariable!: string | null;

  @ApiProperty({ example: true, description: 'Whether writers may choose their own model for the task, which comes first' })
  writerChoice!: boolean;

  @ApiProperty({ type: AiModelOverrideDto, nullable: true })
  override!: AiModelOverrideDto | null;
}

export class AiTaskModelsResponseDto {
  @ApiProperty({ type: [AiTaskModelDto] })
  tasks!: AiTaskModelDto[];

  @ApiProperty({ example: 30, description: 'How long a server keeps the overrides it read: a change applies everywhere within it' })
  cacheSeconds!: number;
}

export class AiTaskParamsDto {
  @ApiProperty({ enum: AI_TASKS, example: 'chat' })
  @IsIn(AI_TASKS)
  task!: AiTask;
}

/** The model a task runs with from now on, checked by its shape only (OpenRouter is not asked). */
export class SetAiModelDto {
  @ApiProperty({ example: 'anthropic/claude-3.5-haiku', maxLength: AI_MODEL_ID_MAX_LENGTH, pattern: AI_MODEL_ID_PATTERN.source })
  @Transform(trim)
  @IsString()
  @MaxLength(AI_MODEL_ID_MAX_LENGTH)
  @Matches(AI_MODEL_ID_PATTERN, { message: 'model must be an OpenRouter model id, such as openai/gpt-4o-mini' })
  model!: string;
}
