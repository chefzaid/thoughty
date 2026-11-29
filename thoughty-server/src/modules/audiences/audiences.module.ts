import { Module } from '@nestjs/common';
import { EntryAudienceController } from './entry-audience.controller';
import { EntryAudienceService } from './entry-audience.service';
import { ReaderListsController } from './reader-lists.controller';
import { ReaderListsService } from './reader-lists.service';

/** Entries shared with selected people: who each one is for, and the lists of approved followers to choose from. */
@Module({
  controllers: [ReaderListsController, EntryAudienceController],
  providers: [ReaderListsService, EntryAudienceService],
  exports: [EntryAudienceService],
})
export class AudiencesModule {}
