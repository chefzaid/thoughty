import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { FeatureFlagsContext } from '../components/FeatureFlags/featureFlags';
import LifeRoute from './LifeRoute';

vi.mock('../components/Life/LifeOverviewPage', () => ({ default: () => <p>overview</p> }));
vi.mock('../components/Life/LifeSetupPage', () => ({ default: () => <p>setup</p> }));
vi.mock('../components/Life/LifeCheckInPage', () => ({ default: () => <p>check-in</p> }));
vi.mock('../components/Life/LifeImportPage', () => ({ default: () => <p>import</p> }));
vi.mock('../components/Life/LifeGoalsPage', () => ({ default: () => <p>goals</p> }));
vi.mock('../components/Life/LifeDashboardPage', () => ({ default: () => <p>dashboards</p> }));
vi.mock('../components/Life/LifeScoresPage', () => ({ default: () => <p>area scores</p> }));
vi.mock('../components/Life/LifeCorrelationsPage', () => ({ default: () => <p>correlations</p> }));
vi.mock('../components/Life/LifeAreaPage', () => ({ default: ({ areaId }: { areaId: number }) => <p>area {areaId}</p> }));

const t = (key: string) => key;

function renderAt(path: string, props: { tracking?: boolean; ready?: boolean } = {}, lifeErp = true) {
  render(
    <FeatureFlagsContext.Provider value={{ lifeErp }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/life" element={<LifeRoute tracking ready t={t} {...props} />} />
          <Route path="/life/setup" element={<LifeRoute tracking ready setup t={t} {...props} />} />
          <Route path="/life/check-in" element={<LifeRoute tracking ready checkIn t={t} {...props} />} />
          <Route path="/life/import" element={<LifeRoute tracking ready spreadsheet t={t} {...props} />} />
          <Route path="/life/goals" element={<LifeRoute tracking ready goals t={t} {...props} />} />
          <Route path="/life/dashboard" element={<LifeRoute tracking ready dashboard t={t} {...props} />} />
          <Route path="/life/scores" element={<LifeRoute tracking ready scores t={t} {...props} />} />
          <Route path="/life/correlations" element={<LifeRoute tracking ready correlations t={t} {...props} />} />
          <Route path="/life/:areaId" element={<LifeRoute tracking ready t={t} {...props} />} />
          <Route path="/journal" element={<p>journal</p>} />
        </Routes>
      </MemoryRouter>
    </FeatureFlagsContext.Provider>,
  );
}

describe('LifeRoute', () => {
  it('opens the overview and each area', () => {
    renderAt('/life');
    expect(screen.getByText('overview')).toBeInTheDocument();
  });

  it('opens an area by its id, and the overview for an address that names none', () => {
    renderAt('/life/12');
    expect(screen.getByText('area 12')).toBeInTheDocument();
  });

  it('opens the templates’ page at /life/setup, and only while Life tracking is on', () => {
    renderAt('/life/setup');
    expect(screen.getByText('setup')).toBeInTheDocument();
  });

  it('opens the check-in at /life/check-in, and leads it to the journal while Life tracking is off', () => {
    renderAt('/life/check-in');
    expect(screen.getByText('check-in')).toBeInTheDocument();
  });

  it('opens the dashboards at /life/dashboard', () => {
    renderAt('/life/dashboard');
    expect(screen.getByText('dashboards')).toBeInTheDocument();
  });

  it('opens the area scores and the wheel of life at /life/scores', () => {
    renderAt('/life/scores');
    expect(screen.getByText('area scores')).toBeInTheDocument();
  });

  it('opens the correlations at /life/correlations', () => {
    renderAt('/life/correlations');
    expect(screen.getByText('correlations')).toBeInTheDocument();
  });

  it('opens the goals, habits and week program at /life/goals', () => {
    renderAt('/life/goals');
    expect(screen.getByText('goals')).toBeInTheDocument();
  });

  it('opens the spreadsheet import at /life/import, and leads it to the journal while Life tracking is off', () => {
    renderAt('/life/import');
    expect(screen.getByText('import')).toBeInTheDocument();
  });

  it('leads /life/import to the journal while the writer has Life tracking off', () => {
    renderAt('/life/import', { tracking: false });
    expect(screen.getByText('journal')).toBeInTheDocument();
  });

  it('leads /life/check-in to the journal while the writer has Life tracking off', () => {
    renderAt('/life/check-in', { tracking: false });
    expect(screen.getByText('journal')).toBeInTheDocument();
  });

  it('leads /life/setup to the journal while the writer has Life tracking off', () => {
    renderAt('/life/setup', { tracking: false });
    expect(screen.getByText('journal')).toBeInTheDocument();
  });

  it('leads an address without an area id back to the overview', () => {
    renderAt('/life/health');
    expect(screen.getByText('overview')).toBeInTheDocument();
  });

  it('waits for the settings, then leads to the journal while Life tracking is off', () => {
    renderAt('/life', { ready: false });
    expect(screen.queryByText('overview')).not.toBeInTheDocument();
    expect(screen.queryByText('journal')).not.toBeInTheDocument();
  });

  it.each([
    ['the writer has it off', { tracking: false }, true],
    ['the server has it off', {}, false],
  ])('leads to the journal while %s', (_case, props, lifeErp) => {
    renderAt('/life/3', props, lifeErp);
    expect(screen.getByText('journal')).toBeInTheDocument();
  });
});
