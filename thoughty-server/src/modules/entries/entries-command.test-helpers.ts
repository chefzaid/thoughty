import type { FeatureFlag } from '@/common/feature-flags';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { EntriesCommandService } from './entries-command.service';

/** The `EntriesCommandService` under test and the collaborator mocks behind it. */
export interface EntriesCommandTestBed {
  service: EntriesCommandService;
  entryRepository: Record<string, jest.Mock>;
  revisionRepository: Record<string, jest.Mock>;
  diaryRepository: Record<string, jest.Mock>;
  entryTaggingService: Record<string, jest.Mock>;
  configService: Record<string, jest.Mock>;
  entryMentions: Record<string, jest.Mock>;
  timeCapsules: Record<string, jest.Mock>;
  inlineImages: Record<string, jest.Mock>;
  audiences: Record<string, jest.Mock>;
  sharedDiaries: Record<string, jest.Mock>;
  entryDiaries: Record<string, jest.Mock>;
}

/**
 * A fresh `EntriesCommandService` over repository mocks. Tagging keeps no tags and the pinned
 * entry limit is 3 until a spec changes them. Every feature flag is on except those given as false.
 */
export function createEntriesCommandTestBed(flags: Partial<Record<FeatureFlag, boolean>> = {}): EntriesCommandTestBed {
  const entryRepository = {
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
    delete: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    query: jest.fn().mockResolvedValue([]),
    save: jest.fn(),
    softDelete: jest.fn(),
    update: jest.fn(),
  };

  const revisionRepository = {
    findOne: jest.fn(),
    remove: jest.fn(),
    save: jest.fn(),
  };

  const diaryRepository = {
    findOne: jest.fn(),
  };

  const entryTaggingService = {
    resolveSavedTags: jest.fn().mockResolvedValue([]),
  };

  const configService = {
    getConfig: jest.fn().mockResolvedValue({ maxPinnedEntries: '3' }),
  };

  // Saving with mentions saves through the entry repository, so specs read what was saved there
  const entryMentions = {
    save: jest.fn((_userId: number, value: unknown) => entryRepository.save(value)),
  };

  const timeCapsules = {
    createSealed: jest.fn(async (_userId: number, written: object) => ({ id: 99, ...written })),
  };

  // Inline images keep the text as written unless a spec says otherwise
  const inlineImages = {
    check: jest.fn(async (_userId: number, draft: { content: string }) => ({ content: draft.content, placed: [] })),
    attachPlaced: jest.fn().mockResolvedValue(undefined),
  };

  // Sharing with selected people keeps every audience as it is unless a spec says otherwise
  const audiences = {
    plan: jest.fn().mockResolvedValue({ kind: 'keep' }),
    apply: jest.fn().mockResolvedValue(undefined),
  };

  // No diary is shared until a spec says so: a diary is writable when the writer owns it
  const sharedDiaries = {
    findMemberEntry: jest.fn().mockResolvedValue(null),
    canWriteIn: jest.fn(async (userId: number, diaryId: number) =>
      Boolean(await diaryRepository.findOne({ where: { id: diaryId, userId } })),
    ),
  };

  // No entry is shown in another diary unless a spec says so (ADR 0027)
  const entryDiaries = {
    checkForNewEntry: jest.fn().mockResolvedValue([]),
    addToNewEntry: jest.fn().mockResolvedValue(undefined),
  };

  const service = new EntriesCommandService(
    entryRepository as never,
    revisionRepository as never,
    diaryRepository as never,
    entryTaggingService as never,
    configService as never,
    entryMentions as never,
    timeCapsules as never,
    inlineImages as never,
    featureFlagsWith(flags),
    audiences as never,
    sharedDiaries as never,
    entryDiaries as never,
  );

  return { service, entryRepository, revisionRepository, diaryRepository, entryTaggingService, configService, entryMentions, timeCapsules, inlineImages, audiences, sharedDiaries, entryDiaries };
}
