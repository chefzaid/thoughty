import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Entry, Setting, Diary, User, Attachment } from '@/database/entities';
import { AttachmentsModule } from '@/modules/attachments';
import { AuthModule } from '@/modules/auth/auth.module';
import { UserConfigModule } from '@/modules/config';
import { DiariesModule } from '@/modules/diaries';
import { EntriesModule } from '@/modules/entries';
import { EntryDiariesModule } from '@/modules/entry-diaries';
import { TimeCapsulesModule } from '@/modules/time-capsules/time-capsules.module';
import { SharedDiariesModule } from '@/modules/shared-diaries/shared-diaries.module';
import { IoController } from './io.controller';
import { IoService } from './io.service';
import { AppImportService } from './app-import.service';
import { MarkdownArchiveService } from './markdown-archive.service';
import { ImportDiaryLinksService } from './import-diary-links.service';
import { ArchiveImportService } from './archive-import.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Entry, Setting, Diary, User, Attachment]),
    AttachmentsModule,
    AuthModule,
    DiariesModule,
    UserConfigModule,
    EntriesModule,
    EntryDiariesModule,
    TimeCapsulesModule,
    SharedDiariesModule,
  ],
  controllers: [IoController],
  providers: [IoService, AppImportService, MarkdownArchiveService, ImportDiaryLinksService, ArchiveImportService],
  exports: [IoService],
})
export class IoModule {}
