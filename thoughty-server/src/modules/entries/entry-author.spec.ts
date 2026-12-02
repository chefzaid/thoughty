import type { Diary, Entry, EntryDiary, User } from '@/database/entities';
import { entryResponderFor, joinEntryDiaries } from './entry-author';

const link = (diaryId: number, name: string) => ({ diaryId, diary: { id: diaryId, name, icon: '👪', color: '#123456' } as Diary }) as EntryDiary;
const entity = (fields: Partial<Entry> = {}) =>
  ({
    id: 7,
    userId: 3,
    diaryId: 2,
    date: '2026-10-21',
    index: 1,
    tags: [],
    content: 'The coast',
    format: 'plain',
    visibility: 'private',
    isFavorite: false,
    isArchived: false,
    isPinned: false,
    createdAt: new Date('2026-10-21T08:30:00Z'),
    rereadOn: '2026-11-21',
    locationName: 'Home',
    diary: { id: 2, name: 'Travel secrets', icon: '✈️', color: '#abcdef' } as Diary,
    user: { id: 3, username: 'ana', avatarUrl: null } as User,
    extraDiaries: [link(4, 'Family'), link(9, 'Notes')],
    ...fields,
  }) as Entry;

describe('entryResponderFor', () => {
  it('answers the reader’s own entry with its other diaries', () => {
    const response = entryResponderFor(3, [])(entity());
    expect(response).toMatchObject({ diary_id: 2, diary_name: 'Travel secrets', also_in: [4, 9] });
    expect(response.linked).toBeUndefined();
    expect(response.author).toBeUndefined();
  });

  it('answers another member’s entry shown in a shared diary as in that diary, read only, without its home or place', () => {
    const response = entryResponderFor(5, [4])(entity());
    expect(response).toMatchObject({
      diary_id: 4,
      diary_name: 'Family',
      diary_icon: '👪',
      diary_color: '#123456',
      linked: true,
      location: null,
      reread_on: null,
      author: { id: 3, username: 'ana', you: false },
    });
    expect(response.also_in).toBeUndefined();
    expect(JSON.stringify(response)).not.toContain('Travel secrets');
  });

  it('names no diary of such an entry when its links were not read', () => {
    const response = entryResponderFor(5, [4])(entity({ extraDiaries: undefined }));
    expect(response).toMatchObject({ diary_id: null, diary_name: undefined, linked: true });
  });

  it('answers another member’s entry homed in a shared diary as before, worked on by any member', () => {
    const response = entryResponderFor(5, [2])(entity());
    expect(response).toMatchObject({ diary_id: 2, author: { username: 'ana' } });
    expect(response.linked).toBeUndefined();
    expect(response.also_in).toBeUndefined();
  });

  it('reads the entries with their other diaries', () => {
    const qb = { leftJoinAndSelect: jest.fn().mockReturnThis() };
    joinEntryDiaries(qb as never);
    expect(qb.leftJoinAndSelect).toHaveBeenCalledWith('e.extraDiaries', 'xd');
    expect(qb.leftJoinAndSelect).toHaveBeenCalledWith('xd.diary', 'xdd');
  });
});
