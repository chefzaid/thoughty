import { useParams } from 'react-router-dom';

import { useFeatureFlag } from '../components/FeatureFlags/featureFlags';
import LifeAreaPage from '../components/Life/LifeAreaPage';
import LifeCheckInPage from '../components/Life/LifeCheckInPage';
import LifeCorrelationsPage from '../components/Life/LifeCorrelationsPage';
import LifeGoalsPage from '../components/Life/LifeGoalsPage';
import LifeDashboardPage from '../components/Life/LifeDashboardPage';
import LifeImportPage from '../components/Life/LifeImportPage';
import LifeOutlookPage from '../components/Life/LifeOutlookPage';
import LifeOverviewPage, { type LifePageProps } from '../components/Life/LifeOverviewPage';
import LifeScoresPage from '../components/Life/LifeScoresPage';
import LifeSetupPage from '../components/Life/LifeSetupPage';
import LifeTimelinePage from '../components/Life/LifeTimelinePage';
import LoadingSpinner from '../components/LoadingSpinner/LoadingSpinner';
import { getPathForView } from '../types';
import Redirect from './Redirect';

export interface LifeRouteProps extends LifePageProps {
  /** The writer turned Life tracking on in Profile. */
  readonly tracking: boolean;
  /** The settings were read, so `tracking` is the writer's own choice. */
  readonly ready: boolean;
  /** `/life/setup`: the templates' page rather than an area's. */
  readonly setup?: boolean;
  /** `/life/check-in`: the periodic check-in rather than an area's page. */
  readonly checkIn?: boolean;
  /** `/life/import`: the spreadsheet import rather than an area's page. */
  readonly spreadsheet?: boolean;
  /** `/life/goals`: the goals, habits and week program rather than an area's page. */
  readonly goals?: boolean;
  /** `/life/dashboard`: the dashboards rather than an area's page. */
  readonly dashboard?: boolean;
  /** `/life/scores`: the area scores and the wheel of life rather than an area's page. */
  readonly scores?: boolean;
  /** `/life/correlations`: what moves together across the metrics and the journal rather than an area's page. */
  readonly correlations?: boolean;
  /** `/life/timeline`: the life timeline rather than an area's page. */
  readonly timeline?: boolean;
  /** `/life/outlook`: the year's outlook and intentions rather than an area's page. */
  readonly outlook?: boolean;
}

/**
 * `/life`, `/life/setup`, `/life/check-in`, `/life/import`, `/life/goals`, `/life/dashboard`, `/life/scores`, `/life/correlations`,
 * `/life/timeline`, `/life/outlook` and `/life/<area>` (ADR 0029): open while the server has Life tracking on and the writer turned it on in Profile; otherwise
 * these addresses lead to the journal, as any unknown one does.
 */
function LifeRoute({ tracking, ready, setup = false, checkIn = false, spreadsheet = false, goals = false, dashboard = false, scores = false, correlations = false, timeline = false, outlook = false, ...pageProps }: Readonly<LifeRouteProps>) {
  const { areaId } = useParams();
  const enabled = useFeatureFlag('lifeErp');
  if (!ready) return <LoadingSpinner />;
  if (!enabled || !tracking) return <Redirect to={getPathForView('journal')} replace />;
  const id = Number(areaId);
  if (setup) return <LifeSetupPage {...pageProps} />;
  if (checkIn) return <LifeCheckInPage {...pageProps} />;
  if (spreadsheet) return <LifeImportPage {...pageProps} />;
  if (goals) return <LifeGoalsPage {...pageProps} />;
  if (dashboard) return <LifeDashboardPage {...pageProps} />;
  if (scores) return <LifeScoresPage {...pageProps} />;
  if (correlations) return <LifeCorrelationsPage {...pageProps} />;
  if (timeline) return <LifeTimelinePage {...pageProps} />;
  if (outlook) return <LifeOutlookPage {...pageProps} />;
  if (areaId === undefined) return <LifeOverviewPage {...pageProps} />;
  if (!Number.isSafeInteger(id) || id < 1) return <Redirect to={getPathForView('life')} replace />;
  return <LifeAreaPage key={id} areaId={id} {...pageProps} />;
}

export default LifeRoute;
