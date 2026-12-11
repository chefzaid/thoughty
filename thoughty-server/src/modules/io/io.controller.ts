import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Res,
  UseGuards,
  HttpCode,
  Logger,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import { diskStorage, memoryStorage } from 'multer';
import { tmpdir } from 'node:os';
import { IoService } from './io.service';
import { AppImportService } from './app-import.service';
import { MarkdownArchiveService } from './markdown-archive.service';
import { ArchiveImportService } from './archive-import.service';
import { responseSink } from './response-sink';
import {
  FormatConfigDto,
  FormatConfigResponseDto,
  SaveFormatResponseDto,
  ExportQueryDto,
  PreviewImportDto,
  ImportDto,
  PreviewResponseDto,
  ImportResponseDto,
  AppImportDto,
  AppImportResponseDto,
  ImportAttachmentsDto,
  ImportAttachmentsResponseDto,
  MAX_IMPORT_FILES,
  ArchivePreviewDto,
  ArchivePreviewResponseDto,
  ArchiveImportDto,
  ArchiveImportResponseDto,
} from './dto';
import { TempUploadCleanupInterceptor } from '@/modules/attachments/temp-upload-cleanup.interceptor';
import { JwtAuthGuard } from '@/modules/auth/guards';
import { AccountActivityService } from '@/modules/auth/account-activity/account-activity.service';
import { CurrentUser, AuthenticatedUser } from '@/common/decorators';
import { writersDayOr } from '@/common/utils';
import { MULTIPART_FIELD_LIMITS } from '@/common/multipart-limits';
import { RATE_LIMITS, throttleDefault } from '@/common/rate-limit.constants';
import { APP_LIMITS, MEBIBYTE } from '@/common/app-settings/app-limits';

const ARCHIVE_UPLOAD_DESCRIPTION =
  'The archive goes to a temporary file as it arrives, up to 50 MB (`importArchiveMb` in Admin › Limits sets the limit ' +
  'in effect). Its directory is checked before anything is unpacked: at most 30,000 files, 512 MB unpacked in all, ' +
  '50 MB per file and 5 MB per entry file, and no path outside its folder (docs/security.md, "Archive imports").';

/** One file and the import's two form fields; the most an admin may set `importArchiveMb` to. */
const ARCHIVE_UPLOAD_OPTIONS = {
  storage: diskStorage({ destination: tmpdir() }),
  limits: { ...MULTIPART_FIELD_LIMITS, fields: 2, parts: 3, fileSize: APP_LIMITS.importArchiveMb.max * MEBIBYTE },
};

function archiveUploadSchema(extra: Record<string, object>) {
  return {
    type: 'object',
    required: ['file'],
    properties: { file: { type: 'string', format: 'binary' }, diaryId: { type: 'integer' }, ...extra },
  };
}

@ApiTags('Import/Export')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('io')
export class IoController {
  private readonly logger = new Logger(IoController.name);

  constructor(
    private readonly ioService: IoService,
    private readonly appImportService: AppImportService,
    private readonly markdownArchiveService: MarkdownArchiveService,
    private readonly archiveImportService: ArchiveImportService,
    private readonly activity: AccountActivityService,
  ) {}

  @Get('format')
  @ApiOperation({ summary: 'Get current file format settings' })
  @ApiResponse({ status: 200, description: 'Format settings', type: FormatConfigResponseDto })
  async getFormat(@CurrentUser() user: AuthenticatedUser): Promise<FormatConfigResponseDto> {
    return this.ioService.getFormat(user.userId);
  }

  @Post('format')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Save file format settings' })
  @ApiResponse({ status: 200, description: 'Settings saved', type: SaveFormatResponseDto })
  async saveFormat(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: FormatConfigDto,
  ): Promise<SaveFormatResponseDto> {
    return this.ioService.saveFormat(user.userId, dto);
  }

  @Get('export')
  @ApiOperation({ summary: 'Export entries as a file, or as a ZIP folder of Markdown files with attachments' })
  @ApiResponse({ status: 200, description: 'File content' })
  async export(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ExportQueryDto,
    @Res() res: Response,
  ) {
    if (query.format === 'zip') {
      await this.sendMarkdownArchive(user.userId, res, query.diaryId, query.today);
      return;
    }

    const { content, filename, contentType } = await this.ioService.export(
      user.userId,
      query.diaryId,
      query.includeVisibility,
      query.format,
      writersDayOr(query.today),
      query.includeLocation,
      // The owner of a shared diary exports it whole (ADR 0026, slice 4); cloud sync keeps the writer's own entries
      true,
    );
    await this.activity.record(user.userId, 'journal_exported');

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (contentType.includes('text/html')) {
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    }
    res.send(content);
  }

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Preview import - parse file and check for duplicates' })
  @ApiResponse({ status: 200, description: 'Parsed entries with duplicate info', type: PreviewResponseDto })
  async preview(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PreviewImportDto,
  ): Promise<PreviewResponseDto> {
    return this.ioService.preview(user.userId, dto);
  }

  @Post('import')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Import entries from parsed content' })
  @ApiResponse({ status: 200, description: 'Import results', type: ImportResponseDto })
  async import(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ImportDto,
  ): Promise<ImportResponseDto> {
    return this.ioService.import(user.userId, dto);
  }

  @Post('import/entries')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.importWrite))
  @ApiOperation({ summary: 'Import a batch of entries from another journaling app (Day One, Journey, Obsidian or Logseq daily notes)' })
  @ApiResponse({ status: 200, description: 'Entry ID for each source entry', type: AppImportResponseDto })
  async importAppEntries(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AppImportDto,
  ): Promise<AppImportResponseDto> {
    return this.appImportService.importEntries(user.userId, dto);
  }

  @Post('import/attachments')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.importWrite))
  @ApiOperation({ summary: 'Attach photos and recordings from an app import to their entries' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['entryIds', 'files'],
      properties: {
        entryIds: { type: 'string', example: '12,12,13' },
        files: { type: 'array', items: { type: 'string', format: 'binary' }, maxItems: MAX_IMPORT_FILES },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Stored attachments', type: ImportAttachmentsResponseDto })
  @UseInterceptors(
    FilesInterceptor('files', MAX_IMPORT_FILES, {
      storage: memoryStorage(),
      limits: {
        ...MULTIPART_FIELD_LIMITS,
        files: MAX_IMPORT_FILES,
        parts: MAX_IMPORT_FILES + 1,
        // The most an admin may set `uploadFileMb` to; the limit in effect is checked per file
        fileSize: APP_LIMITS.uploadFileMb.max * MEBIBYTE,
      },
    }),
  )
  async importAttachments(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFiles() files: Express.Multer.File[],
    @Body() dto: ImportAttachmentsDto,
  ): Promise<ImportAttachmentsResponseDto> {
    return this.appImportService.attachFiles(user.userId, files, dto.entryIds);
  }

  @Post('archive/preview')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.archiveImport))
  @ApiOperation({
    summary: 'Preview the import of a Thoughty Markdown archive (the ZIP file the export makes)',
    description: ARCHIVE_UPLOAD_DESCRIPTION,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: archiveUploadSchema({}) })
  @ApiResponse({ status: 200, description: 'Entries found, duplicates and files to attach', type: ArchivePreviewResponseDto })
  @UseInterceptors(FileInterceptor('file', ARCHIVE_UPLOAD_OPTIONS), TempUploadCleanupInterceptor)
  async previewArchive(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: ArchivePreviewDto,
  ): Promise<ArchivePreviewResponseDto> {
    return this.archiveImportService.preview(user.userId, file, dto);
  }

  @Post('archive/import')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.archiveImport))
  @ApiOperation({
    summary: 'Import a Thoughty Markdown archive (the ZIP file the export makes), its attachments included',
    description: ARCHIVE_UPLOAD_DESCRIPTION,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: archiveUploadSchema({ skipDuplicates: { type: 'boolean', default: true } }) })
  @ApiResponse({ status: 200, description: 'Import results, with the files attached again', type: ArchiveImportResponseDto })
  @UseInterceptors(FileInterceptor('file', ARCHIVE_UPLOAD_OPTIONS), TempUploadCleanupInterceptor)
  async importArchive(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: ArchiveImportDto,
  ): Promise<ArchiveImportResponseDto> {
    return this.archiveImportService.import(user.userId, file, dto);
  }

  private async sendMarkdownArchive(userId: number, res: Response, diaryId?: number, today?: string): Promise<void> {
    const archive = await this.markdownArchiveService.prepare(userId, diaryId, writersDayOr(today));
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${archive.filename}"`);
    try {
      await archive.write(responseSink(res));
      res.end();
      await this.activity.record(userId, 'journal_exported');
    } catch (error) {
      // Headers are already sent, so the only signal left is a cut connection
      this.logger.warn(`Markdown archive for user ${userId} stopped: ${(error as Error).message}`);
      res.destroy();
    }
  }
}
