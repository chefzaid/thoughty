import { IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StrictBoolean, StrictInt } from '@/common/validation';
import { ImportResponseDto, PreviewResponseDto } from './io.dto';

/** The form fields sent with a Markdown archive to preview. */
export class ArchivePreviewDto {
  @ApiPropertyOptional({ description: 'Diary ID: one of the writer’s own, or one shared with them (its entries come in private, as the importer’s)' })
  @IsOptional()
  @StrictInt()
  diaryId?: number;
}

/** The form fields sent with a Markdown archive to import. */
export class ArchiveImportDto extends ArchivePreviewDto {
  @ApiPropertyOptional({ description: 'Skip duplicate entries', default: true })
  @IsOptional()
  @StrictBoolean()
  skipDuplicates?: boolean;
}

export class ArchivePreviewResponseDto extends PreviewResponseDto {
  @ApiProperty({ description: 'Files of the archive its entries name, which the import attaches to them again', example: 3 })
  fileCount: number;
}

export class ArchiveImportResponseDto extends ImportResponseDto {
  @ApiProperty({ description: 'Files attached to the imported entries again', example: 3 })
  attachedCount: number;

  @ApiProperty({
    description:
      'Files left out: of a type Thoughty does not store, over the size limit in effect for their type (Admin › Limits), ' +
      'or a video whose bytes are not one',
    example: 0,
  })
  attachmentsSkippedCount: number;
}
