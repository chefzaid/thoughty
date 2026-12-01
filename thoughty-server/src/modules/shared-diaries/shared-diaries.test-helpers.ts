import type { DataSource } from 'typeorm';
import type { FeatureFlag } from '@/common/feature-flags';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { SharedDiaryAccessService } from './shared-diary-access.service';

/** A real `SharedDiaryAccessService` on the test database: every feature on, except those given as false. */
export function sharedDiaryAccessOn(
  dataSource: DataSource,
  flags: Partial<Record<FeatureFlag, boolean>> = {},
): SharedDiaryAccessService {
  return new SharedDiaryAccessService(dataSource, featureFlagsWith(flags));
}
