import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createTestQueryClient } from '../../test/queryClient';
import { FeatureFlagsContext } from '../FeatureFlags/featureFlags';
import { useFeedParticipation, usePublicEntries } from './feedParticipation';
import { FEED_PARTICIPATION_QUERY_KEY, FeedParticipationProvider } from './FeedParticipationProvider';

const auth = vi.hoisted(() => ({ isAuthenticated: true }));
const fetchFeedParticipation = vi.hoisted(() => vi.fn());

vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../hooks/useFeedService', () => ({ useFeedService: () => ({ fetchFeedParticipation }) }));

let latest: ReturnType<typeof useFeedParticipation> | null = null;

function Probe() {
  const participation = useFeedParticipation();
  latest = participation;
  return <p data-testid="state">{`enabled=${String(participation.enabled)} public=${String(usePublicEntries())}`}</p>;
}

function renderProvider(publicSharing = true, queryClient = createTestQueryClient()) {
  render(
    <QueryClientProvider client={queryClient}>
      <FeatureFlagsContext.Provider value={{ publicSharing }}>
        <FeedParticipationProvider>
          <Probe />
        </FeedParticipationProvider>
      </FeatureFlagsContext.Provider>
    </QueryClientProvider>,
  );
  return queryClient;
}

describe('FeedParticipationProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.isAuthenticated = true;
    latest = null;
  });

  it('counts as on while it loads, then follows what the API says', async () => {
    let answer: (value: unknown) => void = () => undefined;
    fetchFeedParticipation.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    renderProvider();
    expect(screen.getByTestId('state')).toHaveTextContent('enabled=true public=true');

    await act(async () => answer({ data: { enabled: false, madePrivate: 0 }, error: null }));
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('enabled=false public=false'));
  });

  it('takes a saved answer at once, and stays on when it cannot be read', async () => {
    fetchFeedParticipation.mockResolvedValue({ data: null, error: 'publicFeedLoadError' });
    const queryClient = renderProvider();
    await waitFor(() => expect(queryClient.getQueryState(FEED_PARTICIPATION_QUERY_KEY)?.status).toBe('error'));
    expect(screen.getByTestId('state')).toHaveTextContent('enabled=true');

    act(() => latest?.update({ enabled: false, madePrivate: 2 }));
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('enabled=false'));
    expect(queryClient.getQueryData(FEED_PARTICIPATION_QUERY_KEY)).toEqual({ enabled: false, madePrivate: 2 });
  });

  it('asks nothing while signed out, while the flags load, or while sharing is off', () => {
    auth.isAuthenticated = false;
    renderProvider();
    expect(fetchFeedParticipation).not.toHaveBeenCalled();

    auth.isAuthenticated = true;
    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <FeedParticipationProvider><Probe /></FeedParticipationProvider>
      </QueryClientProvider>,
    );
    expect(fetchFeedParticipation).not.toHaveBeenCalled();

    auth.isAuthenticated = true;
    renderProvider(false);
    expect(fetchFeedParticipation).not.toHaveBeenCalled();
    expect(screen.getAllByTestId('state')[2]).toHaveTextContent('enabled=true public=false');
  });
});
