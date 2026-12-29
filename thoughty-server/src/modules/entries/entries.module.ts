import { SharedDiariesModule } from '@/modules/shared-diaries/shared-diaries.module';
import { EntryDiariesModule } from '@/modules/entry-diaries/entry-diaries.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Attachment, Entry, EntryRevision, Diary } from '@/database/entities';
import { AiModule } from '@/modules/ai';
import { UserConfigModule } from '@/modules/config';
import { TimeCapsulesModule } from '@/modules/time-capsules/time-capsules.module';
import { RereadRemindersModule } from '@/modules/reread-reminders/reread-reminders.module';
import { PersonDatesModule } from '@/modules/people/person-dates.module';
import { AudiencesModule } from '@/modules/audiences/audiences.module';
import { EntriesController } from './entries.controller';
import { EntryDiscoveryController } from './entry-discovery.controller';
import { EntriesService } from './entries.service';
import { EntriesQueryService } from './entries-query.service';
import { EntriesCommandService } from './entries-command.service';
import { EntryLookupService } from './entry-lookup.service';
import { EntryListCacheService } from './entry-list-cache.service';
import { EntryListService } from './entry-list.service';
import { EntrySearchService } from './entry-search.service';
import { EntryCalendarService } from './entry-calendar.service';
import { EntryRandomService } from './entry-random.service';
import { EntryComfortReadsService } from './entry-comfort-reads.service';
import { EntryReaderService } from './entry-reader.service';
import { EntryTaggingService } from './entry-tagging.service';
import { EntryTaskListService } from './entry-task-list.service';
import { EntryOpenTasksService } from './entry-open-tasks.service';
import { EntryMentionsService } from './entry-mentions.service';
import { EntryInlineImagesService } from './entry-inline-images.service';
import { EntryChatController } from './entry-chat.controller';
import { EntryChatService } from './entry-chat.service';

@Module({
  imports: [TypeOrmModule.forFeature([Entry, EntryRevision, Diary, Attachment]), UserConfigModule, AiModule, TimeCapsulesModule, RereadRemindersModule, PersonDatesModule, AudiencesModule, SharedDiariesModule, EntryDiariesModule],
  controllers: [EntryDiscoveryController, EntriesController, EntryChatController],
  providers: [
    EntriesService,
    EntriesQueryService,
    EntryLookupService,
    EntriesCommandService,
    EntryListCacheService,
    EntryListService,
    EntrySearchService,
    EntryCalendarService,
    EntryRandomService,
    EntryComfortReadsService,
    EntryReaderService,
    EntryTaggingService,
    EntryTaskListService,
    EntryOpenTasksService,
    EntryMentionsService,
    EntryInlineImagesService,
    EntryChatService,
  ],
  exports: [EntriesService, EntriesQueryService, EntryListCacheService, EntrySearchService, EntryMentionsService, EntryInlineImagesService],
})
export class EntriesModule {}
