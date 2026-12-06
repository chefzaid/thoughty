import { BadRequestException, NotFoundException } from '@nestjs/common';
import { asUnlocked } from '@/common/content-lock/content-lock.test-helpers';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LIFE_EVENT_LIMIT } from './dto';
import { LifeEventsService } from './life-events.service';
import { repositoryDouble } from './life.test-helpers';

const row = (changes: object = {}) => ({
  id: 6, entryId: 120, date: '2024-06-14', title: 'Moved to Lisbon', content: '# Boxes\n\nThe **light** is golden.', areaId: 4, impact: 2,
  photos: [{ id: 88, storedFilename: 'a.webp', originalFilename: 'Lisbon.webp' }], ...changes,
});

describe('LifeEventsService', () => {
  let events: ReturnType<typeof repositoryDouble> & { repository: { update?: jest.Mock; insert?: jest.Mock } };
  let service: LifeEventsService;

  beforeEach(() => {
    events = repositoryDouble();
    Object.assign(events.repository, { update: jest.fn(), insert: jest.fn() });
    service = new LifeEventsService(events.repository as never);
  });

  it('lists the events with their entry’s day, title, first words as plain text and photos, locked entries left out', async () => {
    events.repository.query.mockResolvedValue([row({ impact: '-1' })]);

    await expect(service.list(7)).resolves.toEqual({
      events: [{ id: 6, entryId: 120, date: '2024-06-14', title: 'Moved to Lisbon', excerpt: 'Boxes The light is golden.', areaId: 4, impact: -1, photos: row().photos }],
      limit: LIFE_EVENT_LIMIT,
    });
    const [sql, parameters] = events.repository.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('e.deleted_at IS NULL AND e.sealed_until IS NULL');
    expect(sql).toContain('NOT (e.is_locked OR e.diary_locked)');
    expect(sql).toContain(`a.mimetype LIKE 'image/%'`);
    expect(parameters).toEqual([7, null]);

    await asUnlocked(7, () => service.list(7));
    expect(events.repository.query.mock.calls[1]![0]).not.toContain('is_locked');
  });

  it('marks an entry under the writer’s lock, changes a mark in place, and answers the event', async () => {
    events.repository.query.mockResolvedValueOnce([{ id: 120 }]).mockResolvedValueOnce([{ id: 4 }]).mockResolvedValueOnce([row()]);
    events.repository.findOne.mockResolvedValue(null);

    await expect(service.set(7, 120, { impact: 2, areaId: 4 })).resolves.toMatchObject({ entryId: 120, areaId: 4, impact: 2 });
    expect(events.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_events', 7]);
    expect(events.repository.insert).toHaveBeenCalledWith({ userId: 7, entryId: 120, areaId: 4, impact: 2 });
    // The entry just marked is answered whatever its lock
    expect(events.repository.query.mock.calls[2]![0]).not.toContain('is_locked');
    expect(events.repository.query.mock.calls[2]![1]).toEqual([7, 120]);

    events.repository.query.mockResolvedValueOnce([{ id: 120 }]).mockResolvedValueOnce([row({ areaId: null, impact: -2 })]);
    events.repository.findOne.mockResolvedValue({ id: 6 });
    await expect(service.set(7, 120, { impact: -2 })).resolves.toMatchObject({ areaId: null, impact: -2 });
    expect(events.repository.update).toHaveBeenCalledWith({ id: 6 }, { areaId: null, impact: -2 });
  });

  it('refuses an entry or an area that is not the writer’s, and a new mark past the limit', async () => {
    events.repository.query.mockResolvedValueOnce([]);
    await expectApiError(service.set(7, 999, { impact: 1 }), NotFoundException, 'ENTRY_NOT_FOUND');
    expect(events.repository.query.mock.calls[0]![0]).toContain('sealed_until IS NULL');

    events.repository.query.mockResolvedValueOnce([{ id: 120 }]).mockResolvedValueOnce([]);
    await expectApiError(service.set(7, 120, { impact: 1, areaId: 9 }), NotFoundException, 'LIFE_AREA_NOT_FOUND');

    events.repository.query.mockResolvedValueOnce([{ id: 120 }]);
    events.repository.findOne.mockResolvedValue(null);
    events.repository.count.mockResolvedValue(LIFE_EVENT_LIMIT);
    await expectApiError(service.set(7, 120, { impact: 1 }), BadRequestException, 'LIFE_EVENT_LIMIT_REACHED');
    expect(events.repository.insert).not.toHaveBeenCalled();
  });

  it('takes a mark off, keeping the entry, and says when there was none', async () => {
    await expect(service.unset(7, 120)).resolves.toEqual({ success: true });
    expect(events.repository.delete).toHaveBeenCalledWith({ entryId: 120, userId: 7 });
    events.repository.delete.mockResolvedValue({ affected: 0 });
    await expectApiError(service.unset(7, 120), NotFoundException, 'LIFE_EVENT_NOT_FOUND');
  });
});
