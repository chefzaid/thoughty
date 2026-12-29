import { requestOk, requestOptionalJson, type AuthFetchFunction } from './base';
import type { Config, ProfileStats } from '../../types';
import type { components, paths } from '../../generated/openapi';
import { downloadBlob } from '../../utils/downloadFile';
import { writersToday } from '../../utils/entryDate';

export type StatsApiResponse = components['schemas']['StatsResponseDto'];
/** The preferences as the API answers them, every value as text ("16", "true"). */
export type ApiConfig = components['schemas']['UserConfigDto'];
export type FeatureFlags = paths['/api/config/feature-flags']['get']['responses'][200]['content']['application/json'];

/** The app's settings from the API's text: the on/off preferences become true or false. */
export function fromApiConfig({ readDates, highContrast, streakCard, quietMode, comfortReads, entryLocation, memoirSimpleMode, lifeTracking, onboardingDone, ...preferences }: ApiConfig): Config {
  return {
    ...preferences,
    ...(readDates === undefined ? {} : { readDates: readDates === 'true' }),
    ...(highContrast === undefined ? {} : { highContrast: highContrast === 'true' }),
    ...(streakCard === undefined ? {} : { streakCard: streakCard === 'true' }),
    ...(quietMode === undefined ? {} : { quietMode: quietMode === 'true' }),
    ...(comfortReads === undefined ? {} : { comfortReads: comfortReads === 'true' }),
    ...(entryLocation === undefined ? {} : { entryLocation: entryLocation === 'true' }),
    ...(memoirSimpleMode === undefined ? {} : { memoirSimpleMode: memoirSimpleMode === 'true' }),
    ...(lifeTracking === undefined ? {} : { lifeTracking: lifeTracking === 'true' }),
    ...(onboardingDone === undefined ? {} : { onboardingDone: onboardingDone === 'true' }),
  };
}

export const createConfigService = (authFetch: AuthFetchFunction) => {
  /**
   * Fetch user configuration
   */
  const fetchConfig = async (): Promise<Config | null> => {
    const data = await requestOptionalJson<ApiConfig>(authFetch('/api/config'), 'Error fetching config');
    return data ? fromApiConfig(data) : null;
  };

  /**
   * Update user configuration
   */
  const updateConfig = (newConfig: Config): Promise<boolean> =>
    requestOk(
      authFetch('/api/config', {
        method: 'POST',
        body: JSON.stringify(newConfig),
      }),
      'Error updating config',
    );

  /** The runtime feature flags, or null when they could not be read. */
  const fetchFeatureFlags = (): Promise<FeatureFlags | null> =>
    requestOptionalJson<FeatureFlags>(authFetch('/api/config/feature-flags'), 'Error fetching feature flags');

  /**
   * Fetch profile stats
   */
  const fetchProfileStats = async (): Promise<ProfileStats | null> => {
    const data = await requestOptionalJson<StatsApiResponse>(
      authFetch(`/api/stats?${new URLSearchParams({ today: writersToday() })}`),
      'Error fetching profile stats',
    );
    if (!data) return null;
    const years = Object.keys(data.thoughtsPerYear || {});
    const firstYear = years.length > 0 ? Math.min(...years.map(Number)) : new Date().getFullYear();
    return {
      totalEntries: data.totalThoughts || 0,
      uniqueTags: Object.keys(data.thoughtsPerTag || {}).length,
      firstEntryYear: firstYear,
    };
  };

  /**
   * Download all user data (GDPR)
   */
  const downloadUserData = async (): Promise<boolean> => {
    try {
      const response = await authFetch(`/api/config/download-data?${new URLSearchParams({ today: writersToday() })}`);
      if (!response?.ok) return false;
      const blob = await response.blob();
      const disposition = response.headers.get('Content-Disposition') || '';
      const filenameMatch = /filename="?([^"]+)"?/.exec(disposition);
      const filename = filenameMatch?.[1] || 'thoughty_data.json';
      downloadBlob(blob, filename);
      return true;
    } catch (error) {
      console.error('Error downloading user data:', error);
      return false;
    }
  };

  return {
    fetchConfig,
    updateConfig,
    fetchFeatureFlags,
    fetchProfileStats,
    downloadUserData,
  };
};

export type ConfigService = ReturnType<typeof createConfigService>;
