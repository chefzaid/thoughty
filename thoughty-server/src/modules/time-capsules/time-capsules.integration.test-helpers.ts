import { EntryDiariesService } from '@/modules/entry-diaries/entry-diaries.service';
import type { DataSource } from 'typeorm';
import { sharedDiaryAccessOn } from '@/modules/shared-diaries/shared-diaries.test-helpers';
import { EntryAudienceService } from '@/modules/audiences/entry-audience.service';
import { Attachment, CommentLike, Diary, Entry, EntryComment, EntryLike, EntryRevision, Person, SavedEntry, Setting, UserFollow } from '@/database/entities';
import { EntriesCommandService } from '@/modules/entries/entries-command.service';
import { EntriesQueryService } from '@/modules/entries/entries-query.service';
import { EntriesService } from '@/modules/entries/entries.service';
import { EntryRandomService } from '@/modules/entries/entry-random.service';
import { EntryComfortReadsService } from '@/modules/entries/entry-comfort-reads.service';
import { EntryReaderService } from '@/modules/entries/entry-reader.service';
import { EntryCalendarService } from '@/modules/entries/entry-calendar.service';
import { EntryListCacheService } from '@/modules/entries/entry-list-cache.service';
import { EntryLookupService } from '@/modules/entries/entry-lookup.service';
import { EntryMentionsService } from '@/modules/entries/entry-mentions.service';
import { EntryInlineImagesService } from '@/modules/entries/entry-inline-images.service';
import { EntrySearchService } from '@/modules/entries/entry-search.service';
import { EntryTaskListService } from '@/modules/entries/entry-task-list.service';
import { EntryOpenTasksService } from '@/modules/entries/entry-open-tasks.service';
import { PeopleService } from '@/modules/people/people.service';
import { RecycleBinService } from '@/modules/recycle-bin/recycle-bin.service';
import { CommentsService } from '@/modules/social/comments.service';
import { CommentPolicyService } from '@/modules/social/comment-policy.service';
import { LikesService } from '@/modules/social/likes.service';
import { PublicFeedService } from '@/modules/social/public-feed.service';
import { SavedEntriesService } from '@/modules/social/saved-entries.service';
import { TimeCapsuleDeliveryService } from './time-capsule-delivery.service';
import { timeCapsuleServiceOn } from './time-capsules.test-helpers';
import { rereadReminderServiceOn } from '@/modules/reread-reminders/reread-reminders.test-helpers';
import { personDatesServiceOn } from '@/modules/people/person-dates.test-helpers';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { EntryListService } from '@/modules/entries/entry-list.service';

/** The journal services as the API wires them, on a PostgreSQL integration spec's database, with email captured. */
export function buildTimeCapsuleBed(dataSource: DataSource) {
  const entries = dataSource.getRepository(Entry);
  const revisions = dataSource.getRepository(EntryRevision);
  const comments = dataSource.getRepository(EntryComment);
  const timeCapsules = timeCapsuleServiceOn(dataSource);
  const search = new EntrySearchService(entries);
  const cache = new EntryListCacheService(dataSource, {});
  const configService = { getConfig: jest.fn().mockResolvedValue({ maxPinnedEntries: '3', language: 'en' }) };
  const commands = new EntriesCommandService(
    entries,
    revisions,
    dataSource.getRepository(Diary),
    { resolveSavedTags: async (_user: number, _text: string, tags: string[]) => tags } as never,
    configService as never,
    new EntryMentionsService(entries),
    timeCapsules,
    new EntryInlineImagesService(dataSource.getRepository(Attachment), entries),
    featureFlagsWith(),
    new EntryAudienceService(dataSource),
    sharedDiaryAccessOn(dataSource),
    new EntryDiariesService(dataSource, sharedDiaryAccessOn(dataSource)),
  );
  const queries = new EntriesQueryService(entries, revisions, timeCapsules, rereadReminderServiceOn(dataSource), personDatesServiceOn(dataSource), sharedDiaryAccessOn(dataSource));
  const journal = new EntriesService(
    queries,
    new EntryLookupService(entries, search, sharedDiaryAccessOn(dataSource)),
    commands,
    cache,
    new EntryListService(entries, search, sharedDiaryAccessOn(dataSource)),
    new EntryTaskListService(dataSource, sharedDiaryAccessOn(dataSource)),
    new EntryOpenTasksService(entries, sharedDiaryAccessOn(dataSource)),
    new EntryCalendarService(entries, search, sharedDiaryAccessOn(dataSource)),
    new EntryRandomService(entries, search, sharedDiaryAccessOn(dataSource)),
    new EntryComfortReadsService(entries, sharedDiaryAccessOn(dataSource)),
    new EntryReaderService(entries, search, sharedDiaryAccessOn(dataSource)),
    timeCapsules,
    sharedDiaryAccessOn(dataSource),
  );
  const likes = new LikesService(dataSource.getRepository(EntryLike), dataSource.getRepository(CommentLike), comments, entries);
  const emailService = { isConfigured: () => true, sendRenderedEmail: jest.fn().mockResolvedValue(undefined) };
  const delivery = new TimeCapsuleDeliveryService(
    dataSource,
    timeCapsules,
    configService as never,
    emailService as never,
    { get: (_key: string, fallback: string) => fallback } as never,
  );

  return {
    entries,
    journal,
    timeCapsules,
    delivery,
    emailService,
    bin: new RecycleBinService(
      dataSource,
      entries,
      dataSource.getRepository(Attachment),
      { removeStoredFiles: jest.fn().mockResolvedValue([]) } as never,
      configService as never,
      sharedDiaryAccessOn(dataSource),
    ),
    people: new PeopleService(dataSource.getRepository(Person)),
    feed: new PublicFeedService(
      entries,
      dataSource.getRepository(UserFollow),
      comments,
      likes,
      new SavedEntriesService(dataSource.getRepository(SavedEntry), entries),
      search,
    ),
    comments: new CommentsService(
      comments,
      entries,
      likes,
      new CommentPolicyService(dataSource.getRepository(Setting), dataSource.getRepository(UserFollow)),
    ),
  };
}
