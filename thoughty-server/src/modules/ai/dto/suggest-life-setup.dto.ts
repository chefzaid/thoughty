import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { APP_LANGUAGES, type AppLanguage } from '@/modules/config/dto/config.dto';
import { LIFE_METRIC_API_FREQUENCIES, type LifeMetricApiFrequency } from '@/modules/life/dto/life-metrics.dto';
import { LIFE_TEMPLATE_NEW_METRIC_TYPES } from '@/modules/life/dto/life-templates.dto';

export const SUGGESTED_LIFE_METRIC_TYPES = LIFE_TEMPLATE_NEW_METRIC_TYPES;
export type SuggestedLifeMetricType = (typeof SUGGESTED_LIFE_METRIC_TYPES)[number];

export class SuggestLifeSetupDto {
  @ApiProperty({
    description: 'Short description of the writer’s life, routines and goals to suggest matching Life tracking areas and metrics',
    minLength: 10,
    maxLength: 1000,
    example: 'Freelance developer training for a half marathon, reading more books and saving for a home.',
  })
  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  description!: string;

  @ApiPropertyOptional({
    description: 'Language for suggested custom metric names',
    enum: APP_LANGUAGES,
    example: 'en',
  })
  @IsOptional()
  @IsIn(APP_LANGUAGES)
  language?: AppLanguage;
}

export class SuggestedLifeSetupMetricDto {
  @ApiProperty({ example: 'Weekly running distance' })
  name!: string;

  @ApiProperty({ enum: SUGGESTED_LIFE_METRIC_TYPES, example: 'number' })
  type!: SuggestedLifeMetricType;

  @ApiProperty({ enum: LIFE_METRIC_API_FREQUENCIES, example: 'week' })
  frequency!: LifeMetricApiFrequency;
}

export class SuggestedLifeSetupAreaDto {
  @ApiProperty({ description: 'Key of an area from the Life tracking template catalogue', example: 'workout' })
  key!: string;

  @ApiProperty({ type: [String], description: 'Keys of catalogue metrics in this area', example: ['training-days', 'stamina'] })
  metrics!: string[];

  @ApiProperty({ type: [String], description: 'Keys of catalogue logs in this area', example: [] })
  logs!: string[];

  @ApiProperty({ type: [SuggestedLifeSetupMetricDto], description: 'Additional custom metrics tailored to the writer’s goals' })
  newMetrics!: SuggestedLifeSetupMetricDto[];
}

export class SuggestLifeSetupResponseDto {
  @ApiProperty({ type: [SuggestedLifeSetupAreaDto] })
  areas!: SuggestedLifeSetupAreaDto[];
}
