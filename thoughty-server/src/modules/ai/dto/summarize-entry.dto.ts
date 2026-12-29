import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { StrictBoolean, StrictInt } from '@/common/validation';
import { AiConsentProperty } from '@/common/diary-ai';

export class SummarizeEntryDto {
  @ApiProperty({ description: 'ID of the journal entry to summarize', minimum: 1 })
  @StrictInt()
  @Min(1)
  entryId!: number;

  @ApiPropertyOptional({
    description: 'Details or topics the summary should emphasize',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  includeDetails?: string;

  @ApiPropertyOptional({
    description: 'Details or topics the summary should omit',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  excludeDetails?: string;

  @ApiPropertyOptional({
    description: 'Include non-sensitive Life tracking area scores and log highlights around the entry date (or linked to the entry) when Life tracking is on',
  })
  @IsOptional()
  @StrictBoolean()
  includeLife?: boolean;

  @AiConsentProperty()
  aiConsent?: boolean;
}

export class EntrySummaryResponseDto {
  @ApiProperty({ description: 'Generated summary of the journal entry' })
  summary!: string;
}
