import type { Entry } from '@/database/entities';
import { withExportDiaries } from './io-export-diaries';

const names = new Map([[1, 'Mine'], [2, 'Travel'], [3, 'Family']]);
const entry = (extra: Partial<Entry>) => ({ id: 1, userId: 7, diaryId: 2, extraDiaries: [{ diaryId: 3 }], ...extra }) as Entry;

describe('withExportDiaries', () => {
  it('names the home and the other diaries when every diary is exported', () => {
    expect(withExportDiaries([entry({})], 7, undefined, names)).toEqual([
      expect.objectContaining({ diaryName: 'Travel', alsoIn: ['Family'] }),
    ]);
  });

  it('names every diary but the one exported, the home included', () => {
    const [exported] = withExportDiaries([entry({})], 7, 3, names);
    expect(exported).toMatchObject({ alsoIn: ['Travel'] });
    expect(exported).not.toHaveProperty('diaryName');
  });

  it('names no other diary of another member’s entry, of one in a single diary, or of a diary it may not name', () => {
    expect(withExportDiaries([entry({ userId: 8 })], 7, undefined, names)[0]).not.toHaveProperty('alsoIn');
    expect(withExportDiaries([entry({ extraDiaries: undefined })], 7, undefined, names)[0]).not.toHaveProperty('alsoIn');
    expect(withExportDiaries([entry({ extraDiaries: [{ diaryId: 99 }] as never, diaryId: null })], 7, undefined, names)[0]).toEqual(
      expect.objectContaining({ diaryName: undefined }),
    );
  });
});
