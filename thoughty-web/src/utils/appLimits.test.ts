import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { currentAppLimits, DEFAULT_APP_LIMITS, setAppLimits, useAppLimits } from './appLimits';
import { getTranslation } from './translations';

describe('app limits', () => {
  afterEach(() => setAppLimits(DEFAULT_APP_LIMITS));

  it('starts at the API’s defaults and keeps the limits it says', () => {
    expect(currentAppLimits()).toBe(DEFAULT_APP_LIMITS);
    const lowered = { ...DEFAULT_APP_LIMITS, groupMembers: 8 };
    setAppLimits(lowered);
    expect(currentAppLimits()).toBe(lowered);
    // The same values again change nothing
    setAppLimits({ ...lowered });
    expect(currentAppLimits()).toBe(lowered);
  });

  it('draws a component again when the limits change', () => {
    const { result } = renderHook(() => useAppLimits());
    expect(result.current.pushDevices).toBe(10);
    act(() => setAppLimits({ ...DEFAULT_APP_LIMITS, pushDevices: 3 }));
    expect(result.current.pushDevices).toBe(3);
  });

  it('fills a limit named in any translation, a given value coming first', () => {
    setAppLimits({ ...DEFAULT_APP_LIMITS, groupMembers: 8 });
    expect(getTranslation('en', 'apiError_GROUP_FULL')).toBe('This group cannot take more writers: a group holds 8 at most, its creator included.');
    expect(getTranslation('en', 'groupFull', { limit: 12 })).toContain('12');
  });
});
