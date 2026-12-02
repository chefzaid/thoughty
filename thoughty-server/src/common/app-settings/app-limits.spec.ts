import { APP_LIMIT_KEYS, APP_LIMITS, appLimitSettingKey, effectiveLimit, effectiveLimits, isAppLimitKey } from './app-limits';

describe('app limits', () => {
  it('keeps every default within its bounds', () => {
    for (const key of APP_LIMIT_KEYS) {
      const { default: fallback, min, max } = APP_LIMITS[key];
      expect(min).toBeGreaterThanOrEqual(1);
      expect(fallback).toBeGreaterThanOrEqual(min);
      expect(fallback).toBeLessThanOrEqual(max);
    }
  });

  it('takes a stored whole number within the bounds, and the default for anything else', () => {
    expect(effectiveLimit('pushDevices', '4')).toBe(4);
    expect(effectiveLimit('pushDevices', '20')).toBe(20);
    expect(effectiveLimit('pushDevices', undefined)).toBe(10);
    expect(effectiveLimit('pushDevices', '0')).toBe(10);
    expect(effectiveLimit('pushDevices', '21')).toBe(10);
    expect(effectiveLimit('pushDevices', '2.5')).toBe(10);
    expect(effectiveLimit('pushDevices', 'many')).toBe(10);
    expect(effectiveLimit('pushDevices', '')).toBe(10);
  });

  it('reads every limit from the settings, by its key', () => {
    expect(appLimitSettingKey('groupMembers')).toBe('limit.groupMembers');
    expect(effectiveLimits(new Map([['limit.groupMembers', '8'], ['limit.unknown', '3']]))).toEqual({
      uploadFileMb: 5,
      uploadVideoMb: 50,
      importArchiveMb: 50,
      pushDevices: 10,
      groupMembers: 8,
      sharedDiaryMembers: 20,
      diaryInvitesPerHour: 20,
      messageRequestsPerHour: 10,
    });
    expect(isAppLimitKey('groupMembers')).toBe(true);
    expect(isAppLimitKey('toString')).toBe(false);
  });
});
