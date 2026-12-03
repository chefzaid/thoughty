import { describe, expect, it } from 'vitest';

import { moveItem, reorderWithin } from './lifeOrder';

describe('lifeOrder', () => {
  it('moves an item inside a list, and keeps the list when the move goes nowhere', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'c', 'b']);
    expect(moveItem(['a', 'b'], 0, 2)).toEqual(['a', 'b']);
    expect(moveItem(['a', 'b'], -1, 0)).toEqual(['a', 'b']);
    expect(moveItem(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
  });

  it('moves inside a group while the rest of the list keeps its places', () => {
    // 2 and 4 are archived: moving 3 above 1 among the others leaves them where they were
    expect(reorderWithin([1, 2, 3, 4, 5], [1, 3, 5], 1, 0)).toEqual([3, 2, 1, 4, 5]);
    expect(reorderWithin([1, 2, 3], [1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(reorderWithin([1, 2, 3], [2], 0, 1)).toEqual([1, 2, 3]);
  });
});
