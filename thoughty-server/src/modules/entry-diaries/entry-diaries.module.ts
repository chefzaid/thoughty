import { Module } from '@nestjs/common';
import { SharedDiariesModule } from '@/modules/shared-diaries/shared-diaries.module';
import { EntryDiariesController } from './entry-diaries.controller';
import { EntryDiariesService } from './entry-diaries.service';

/** An entry in several diaries, one of them its home (ADR 0027). */
@Module({
  imports: [SharedDiariesModule],
  controllers: [EntryDiariesController],
  providers: [EntryDiariesService],
  exports: [EntryDiariesService],
})
export class EntryDiariesModule {}
