import { useQuery } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createEntriesService } from '../../services/api';

/**
 * The writer's tags, the journal's and their log items' (one tag concept across entries and logs), for a log item's tag
 * picker to suggest; none while they load or cannot be read.
 */
export function useWriterTags(): string[] {
  const entries = useAuthenticatedService(createEntriesService);
  const usage = useQuery({
    queryKey: ['tags', 'usage'],
    queryFn: async () => (await entries.fetchTagUsage()) ?? [],
    staleTime: 60_000,
  });
  return (usage.data ?? []).filter((each) => each.count > 0 || each.lifeItemCount > 0).map((each) => each.tag);
}
