import { ServiceUnavailableException } from '@nestjs/common';
import { createEntriesCommandTestBed } from './entries-command.test-helpers';

/** The real-time announcements a test bed's entry repository sent: the parameters of each `pg_notify`. */
const announced = (entryRepository: Record<string, jest.Mock>) =>
  entryRepository.query.mock.calls.filter(([sql]) => String(sql).includes('pg_notify')).map(([, parameters]) => parameters);

const disabled = expect.objectContaining({
  response: expect.objectContaining({ code: 'FEATURE_DISABLED' }),
});

describe('EntriesCommandService while public sharing is off', () => {
  const entry = (visibility: 'public' | 'private') => ({
    id: 3,
    userId: 1,
    date: '2024-01-15',
    index: 1,
    content: 'Saved text',
    format: 'plain',
    visibility,
    tags: [],
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('refuses a new public entry and saves nothing', async () => {
    const { service, entryRepository } = createEntriesCommandTestBed({ publicSharing: false });

    await expect(service.create(1, { text: 'Hello', tags: [], visibility: 'public' })).rejects.toThrow(ServiceUnavailableException);
    await expect(service.create(1, { text: 'Hello', tags: [], visibility: 'public' })).rejects.toEqual(disabled);
    expect(entryRepository.save).not.toHaveBeenCalled();
  });

  it('still creates private entries', async () => {
    const { service, entryRepository, diaryRepository } = createEntriesCommandTestBed({ publicSharing: false });
    diaryRepository.findOne.mockResolvedValue({ id: 4 });
    entryRepository.count.mockResolvedValue(0);
    entryRepository.save.mockResolvedValue({ id: 8 });

    await expect(service.create(1, { text: 'Hello', tags: [], visibility: 'private' })).resolves.toEqual({ success: true, entryId: 8 });
  });

  it('refuses to make a private entry public, before keeping a revision', async () => {
    const { service, entryRepository, revisionRepository } = createEntriesCommandTestBed({ publicSharing: false });
    entryRepository.findOne.mockResolvedValue(entry('private'));

    await expect(service.update(1, 3, { text: 'Edited', tags: [], date: '2024-01-15', visibility: 'public' })).rejects.toEqual(disabled);
    await expect(service.updateVisibility(1, 3, 'public')).rejects.toEqual(disabled);
    // Sharing with selected people is sharing too
    await expect(service.updateVisibility(1, 3, 'selected', { readerIds: [7], listIds: [] })).rejects.toEqual(disabled);
    await expect(service.create(1, { text: 'Hello', tags: [], visibility: 'selected' })).rejects.toEqual(disabled);
    expect(revisionRepository.save).not.toHaveBeenCalled();
    expect(entryRepository.save).not.toHaveBeenCalled();
  });

  it('keeps an entry that is already public editable as it is, and lets it become private', async () => {
    const { service, entryRepository } = createEntriesCommandTestBed({ publicSharing: false });
    entryRepository.findOne.mockResolvedValue(entry('public'));
    entryRepository.save.mockImplementation(async (value: unknown) => value);

    const edited = await service.update(1, 3, { text: 'Edited', tags: [], date: '2024-01-15', visibility: 'public' });
    expect(edited.entry.visibility).toBe('public');

    entryRepository.findOne.mockResolvedValue(entry('public'));
    const hidden = await service.updateVisibility(1, 3, 'private');
    expect(hidden.entry.visibility).toBe('private');
  });

  it('refuses to make entries public in bulk, and still makes them private', async () => {
    const { service, entryRepository } = createEntriesCommandTestBed({ publicSharing: false });
    entryRepository.find.mockResolvedValue([entry('private')]);

    await expect(service.bulkOperation(1, { ids: [3], action: 'visibility', visibility: 'public' })).rejects.toEqual(disabled);
    expect(entryRepository.update).not.toHaveBeenCalled();

    await expect(service.bulkOperation(1, { ids: [3], action: 'visibility', visibility: 'private' }))
      .resolves.toEqual({ success: true, affectedCount: 1 });
  });

  it('makes entries public while public sharing is on', async () => {
    const { service, entryRepository } = createEntriesCommandTestBed();
    entryRepository.findOne.mockResolvedValue(entry('private'));
    entryRepository.save.mockImplementation(async (value: unknown) => value);

    const published = await service.updateVisibility(1, 3, 'public');

    expect(published.entry.visibility).toBe('public');
  });
});

describe('EntriesCommandService for a writer out of the public feed', () => {
  const outOfFeed = expect.objectContaining({ response: expect.objectContaining({ code: 'PUBLIC_FEED_OFF' }) });
  const entry = (visibility: 'public' | 'private' | 'selected') => ({
    id: 3,
    userId: 1,
    date: '2024-01-15',
    index: 1,
    content: 'Saved text',
    format: 'plain',
    visibility,
    tags: [],
  });
  /** Answers the public feed question (`public_feed = false`) with a row: the writer turned it off. */
  const bed = () => {
    const testBed = createEntriesCommandTestBed();
    testBed.entryRepository.query.mockImplementation(async (sql: string) =>
      String(sql).includes('public_feed = false') ? [{}] : [],
    );
    return testBed;
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('refuses a public entry, alone or in bulk, and saves nothing', async () => {
    const { service, entryRepository } = bed();
    await expect(service.create(1, { text: 'Hello', tags: [], visibility: 'public' })).rejects.toEqual(outOfFeed);
    entryRepository.findOne.mockResolvedValue(entry('private'));
    await expect(service.updateVisibility(1, 3, 'public')).rejects.toEqual(outOfFeed);
    await expect(service.update(1, 3, { text: 'Edited', tags: [], date: '2024-01-15', visibility: 'public' })).rejects.toEqual(outOfFeed);
    entryRepository.find.mockResolvedValue([entry('private')]);
    await expect(service.bulkOperation(1, { ids: [3], action: 'visibility', visibility: 'public' })).rejects.toEqual(outOfFeed);
    expect(entryRepository.save).not.toHaveBeenCalled();
    expect(entryRepository.update).not.toHaveBeenCalled();
  });

  it('still shares with selected people and makes entries private', async () => {
    const { service, entryRepository } = bed();
    entryRepository.save.mockImplementation(async (value: unknown) => value);
    entryRepository.findOne.mockResolvedValue(entry('private'));
    const shared = await service.updateVisibility(1, 3, 'selected', { readerIds: [7], listIds: [] });
    expect(shared.entry.visibility).toBe('selected');
    entryRepository.findOne.mockResolvedValue(entry('selected'));
    const hidden = await service.updateVisibility(1, 3, 'private');
    expect(hidden.entry.visibility).toBe('private');
  });
});

describe("EntriesCommandService telling the writer's followers", () => {
  const published = (...entryIds: number[]) => [
    'thoughty_realtime',
    [JSON.stringify({ type: 'published', authorId: 1, entryIds })],
  ];
  const entry = (visibility: 'public' | 'private', extra: Record<string, unknown> = {}) => ({
    id: 3,
    userId: 1,
    date: '2024-01-15',
    index: 1,
    content: 'Saved text',
    format: 'plain',
    visibility,
    tags: [],
    ...extra,
  });
  const edit = (visibility: 'public' | 'private') => ({ text: 'Edited', tags: [], date: '2024-01-15', visibility });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('announces a new public entry, once it is saved, and nothing for a private one', async () => {
    const { service, entryRepository, diaryRepository } = createEntriesCommandTestBed();
    diaryRepository.findOne.mockResolvedValue({ id: 4 });
    entryRepository.count.mockResolvedValue(0);
    entryRepository.save.mockImplementation(async (value: object) => ({ id: 8, ...value }));

    await service.create(1, { text: 'Hello', tags: [], visibility: 'private' });
    expect(announced(entryRepository)).toEqual([]);

    await service.create(1, { text: 'Hello', tags: [], visibility: 'public' });
    expect(announced(entryRepository)).toEqual([published(8)]);
  });

  it('announces an entry made public by an edit or the visibility switch, not one public already', async () => {
    const { service, entryRepository } = createEntriesCommandTestBed();
    entryRepository.save.mockImplementation(async (value: unknown) => value);

    entryRepository.findOne.mockResolvedValue(entry('public'));
    await service.update(1, 3, edit('public'));
    entryRepository.findOne.mockResolvedValue(entry('public'));
    await service.updateVisibility(1, 3, 'public');
    entryRepository.findOne.mockResolvedValue(entry('private'));
    await service.updateVisibility(1, 3, 'private');
    // An archived entry is not in the feed
    entryRepository.findOne.mockResolvedValue(entry('private', { isArchived: true }));
    await service.updateVisibility(1, 3, 'public');
    expect(announced(entryRepository)).toEqual([]);

    entryRepository.findOne.mockResolvedValue(entry('private'));
    await service.update(1, 3, edit('public'));
    entryRepository.findOne.mockResolvedValue(entry('private'));
    await service.updateVisibility(1, 3, 'public');
    expect(announced(entryRepository)).toEqual([published(3), published(3)]);
  });

  it('announces a bulk publish once, when one of the entries was private', async () => {
    const { service, entryRepository } = createEntriesCommandTestBed();

    entryRepository.find.mockResolvedValue([entry('public')]);
    await service.bulkOperation(1, { ids: [3], action: 'visibility', visibility: 'public' });
    expect(announced(entryRepository)).toEqual([]);

    entryRepository.find.mockResolvedValue([entry('public'), entry('private', { id: 4 }), entry('private', { id: 5 })]);
    await service.bulkOperation(1, { ids: [3, 4, 5], action: 'visibility', visibility: 'public' });
    expect(announced(entryRepository)).toEqual([published(4, 5)]);
  });

  it('announces an entry shared with selected people once its readers are stored, and one made selected from public', async () => {
    const { service, entryRepository, diaryRepository, audiences } = createEntriesCommandTestBed();
    diaryRepository.findOne.mockResolvedValue({ id: 4 });
    entryRepository.count.mockResolvedValue(0);
    entryRepository.save.mockImplementation(async (value: object) => ({ id: 8, ...value }));
    const plan = { kind: 'replace', readerIds: [7], listIds: [] };
    audiences.plan.mockResolvedValue(plan);
    const audience = { readerIds: [7], listIds: [] };

    await service.create(1, { text: 'Hello', tags: [], visibility: 'selected', audience });
    expect(audiences.plan).toHaveBeenCalledWith(1, 'selected', audience);
    expect(audiences.apply).toHaveBeenCalledWith([8], plan);
    const notifyCall = entryRepository.query.mock.calls.findIndex(([sql]) => String(sql).includes('pg_notify'));
    expect(audiences.apply.mock.invocationCallOrder[0]).toBeLessThan(entryRepository.query.mock.invocationCallOrder[notifyCall]);
    expect(announced(entryRepository)).toEqual([published(8)]);

    entryRepository.query.mockClear();
    entryRepository.findOne.mockResolvedValue(entry('public'));
    await service.updateVisibility(1, 3, 'selected', audience);
    expect(audiences.plan).toHaveBeenLastCalledWith(1, 'selected', audience, 'public');
    expect(announced(entryRepository)).toEqual([published(3)]);
  });

  it('shares a time capsule with no one, and a bulk change with the same readers for every entry', async () => {
    const { service, entryRepository, diaryRepository, audiences } = createEntriesCommandTestBed();
    diaryRepository.findOne.mockResolvedValue({ id: 4 });
    entryRepository.count.mockResolvedValue(0);
    const seal = { opensOn: '2030-01-01', timeZone: 'UTC' };

    await service.create(1, { text: 'Later', tags: [], visibility: 'selected', seal } as never);
    expect(audiences.plan).toHaveBeenCalledWith(1, 'private', undefined);

    const audience = { readerIds: [], listIds: [2] };
    entryRepository.find.mockResolvedValue([entry('private'), entry('private', { id: 4 })]);
    await service.bulkOperation(1, { ids: [3, 4], action: 'visibility', visibility: 'selected', audience });
    expect(audiences.plan).toHaveBeenLastCalledWith(1, 'selected', audience, undefined);
    expect(audiences.apply).toHaveBeenLastCalledWith([3, 4], { kind: 'keep' });

    // Made private, entries that were shared with selected people lose their readers
    entryRepository.find.mockResolvedValue([entry('private'), { ...entry('private', { id: 4 }), visibility: 'selected' }]);
    await service.bulkOperation(1, { ids: [3, 4], action: 'visibility', visibility: 'private' });
    expect(audiences.plan).toHaveBeenLastCalledWith(1, 'private', undefined, 'selected');
  });

  it('refuses to share while moderation suspended or banned the writer, and still saves privately', async () => {
    const { service, entryRepository, diaryRepository } = createEntriesCommandTestBed();
    diaryRepository.findOne.mockResolvedValue({ id: 4 });
    entryRepository.count.mockResolvedValue(0);
    entryRepository.save.mockImplementation(async (value: object) => ({ id: 8, ...value }));
    entryRepository.query.mockResolvedValue([{ restricted: 1 }]);
    const restricted = expect.objectContaining({ response: expect.objectContaining({ code: 'SHARING_RESTRICTED' }) });

    await expect(service.create(1, { text: 'Hello', tags: [], visibility: 'public' })).rejects.toEqual(restricted);
    expect(entryRepository.query).toHaveBeenCalledWith(expect.stringContaining('sharing_banned_at IS NOT NULL'), [1]);
    entryRepository.findOne.mockResolvedValue(entry('private'));
    await expect(service.updateVisibility(1, 3, 'selected', { readerIds: [7], listIds: [] })).rejects.toEqual(restricted);
    entryRepository.find.mockResolvedValue([entry('private')]);
    await expect(service.bulkOperation(1, { ids: [3], action: 'visibility', visibility: 'public' })).rejects.toEqual(restricted);
    expect(entryRepository.save).not.toHaveBeenCalled();

    await expect(service.create(1, { text: 'Hello', tags: [], visibility: 'private' })).resolves.toEqual({ success: true, entryId: 8 });
    // An entry shared already can still be saved as it is, or made private
    entryRepository.findOne.mockResolvedValue(entry('public'));
    await expect(service.updateVisibility(1, 3, 'private')).resolves.toEqual(expect.objectContaining({ success: true }));
  });
});
