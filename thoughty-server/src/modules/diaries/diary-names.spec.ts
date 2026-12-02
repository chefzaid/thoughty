import { diaryNameKey, findOrCreateDiaries } from './diary-names';

describe('findOrCreateDiaries', () => {
  it('tells names apart as the unique index does', () => {
    expect(diaryNameKey('  Family ')).toBe(diaryNameKey('family'));
  });

  it('matches the first diary of a name, creates the missing ones once, and skips blank names', async () => {
    const load = jest.fn(async () => [{ id: 3, name: 'Family' }, { id: 8, name: 'family' }]);
    const create = jest.fn(async (_userId: number, dto: { name: string }) => ({ id: 9, name: dto.name }));

    const named = await findOrCreateDiaries(7, ['FAMILY', ' ', 'Notes', 'notes '], load, { create } as never);

    expect(named).toEqual({ ids: new Map([['family', 3], ['notes', 9]]), created: ['Notes'] });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('loads nothing when no name is given', async () => {
    const load = jest.fn();
    await expect(findOrCreateDiaries(7, [''], load, { create: jest.fn() } as never)).resolves.toEqual({ ids: new Map(), created: [] });
    expect(load).not.toHaveBeenCalled();
  });
});
