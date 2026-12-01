import { SharedDiariesModule } from '@/modules/shared-diaries/shared-diaries.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Attachment, Entry } from '@/database/entities';
import { AttachmentsController } from './attachments.controller';
import { AttachmentsService } from './attachments.service';
import { AudioTranscriptionService } from './audio-transcription.service';
import { VideoPosterService } from './video-poster.service';
import { LocalTranscriptService } from './local-transcript.service';
import { AiModule } from '@/modules/ai/ai.module';
import { UserConfigModule } from '@/modules/config';

@Module({
  imports: [TypeOrmModule.forFeature([Attachment, Entry]), AiModule, UserConfigModule, SharedDiariesModule],
  controllers: [AttachmentsController],
  providers: [AttachmentsService, AudioTranscriptionService, LocalTranscriptService, VideoPosterService],
  exports: [AttachmentsService],
})
export class AttachmentsModule {}
