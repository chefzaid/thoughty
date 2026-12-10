import type { ComponentProps } from 'react';
import { Route, Routes } from 'react-router-dom';

import {
  getLifeCheckInPath, getLifeCorrelationsPath, getLifeDashboardPath, getLifeGoalsPath, getLifeImportPath, getLifeOutlookPath, getLifeScoresPath, getLifeSetupPath, getLifeTimelinePath,
  getPathForView, MOVED_VIEW_PATHS,
} from '../types';
import DiariesRoute from './DiariesRoute';
import FeedRoute from './FeedRoute';
import ImportExportRoute from './ImportExportRoute';
import JournalRoute from './JournalRoute';
import LifeRoute from './LifeRoute';
import MemoirRoute from './MemoirRoute';
import ModerationPage from '../components/Moderation/ModerationPage';
import AdminAiAccessPage from '../components/Admin/AdminAiAccessPage';
import AdminAiModelsPage from '../components/Admin/AdminAiModelsPage';
import AdminAiUsagePage from '../components/Admin/AdminAiUsagePage';
import AdminSettingsPage from '../components/Admin/AdminSettingsPage';
import MessagesRoute from './MessagesRoute';
import PeopleRoute from './PeopleRoute';
import ProfileRoute from './ProfileRoute';
import RecycleBinRoute from './RecycleBinRoute';
import SimpleMemoirRoute from './SimpleMemoirRoute';
import ReviewRoute from './ReviewRoute';
import StatsRoute from './StatsRoute';
import TagManagerRoute from './TagManagerRoute';
import TasksRoute from './TasksRoute';
import WelcomeRoute from './WelcomeRoute';
import Redirect from './Redirect';

interface AuthenticatedRoutesProps {
  diariesRouteProps: ComponentProps<typeof DiariesRoute>;
  feedRouteProps: ComponentProps<typeof FeedRoute>;
  importExportRouteProps: ComponentProps<typeof ImportExportRoute>;
  journalRouteProps: ComponentProps<typeof JournalRoute>;
  lifeRouteProps: ComponentProps<typeof LifeRoute>;
  memoirRouteProps: ComponentProps<typeof MemoirRoute>;
  messagesRouteProps: ComponentProps<typeof MessagesRoute>;
  /** The Admin area's pages, which take the theme, the language and the words alone. */
  adminRouteProps: ComponentProps<typeof ModerationPage>;
  peopleRouteProps: ComponentProps<typeof PeopleRoute>;
  profileRouteProps: ComponentProps<typeof ProfileRoute>;
  recycleBinRouteProps: ComponentProps<typeof RecycleBinRoute>;
  reviewRouteProps: ComponentProps<typeof ReviewRoute>;
  statsRouteProps: ComponentProps<typeof StatsRoute>;
  tagManagerRouteProps: ComponentProps<typeof TagManagerRoute>;
  tasksRouteProps: ComponentProps<typeof TasksRoute>;
  welcomeRouteProps: ComponentProps<typeof WelcomeRoute>;
}

function AuthenticatedRoutes({
  diariesRouteProps,
  feedRouteProps,
  importExportRouteProps,
  journalRouteProps,
  lifeRouteProps,
  memoirRouteProps,
  messagesRouteProps,
  adminRouteProps,
  peopleRouteProps,
  profileRouteProps,
  recycleBinRouteProps,
  reviewRouteProps,
  statsRouteProps,
  tagManagerRouteProps,
  tasksRouteProps,
  welcomeRouteProps,
}: Readonly<AuthenticatedRoutesProps>) {
  return (
    <Routes>
      <Route path={getPathForView('welcome')} element={<WelcomeRoute {...welcomeRouteProps} />} />
      <Route path={getPathForView('profile')} element={<ProfileRoute {...profileRouteProps} />} />
      <Route path={getPathForView('tags')} element={<TagManagerRoute {...tagManagerRouteProps} />} />
      <Route path={getPathForView('people')} element={<PeopleRoute {...peopleRouteProps} />} />
      <Route path={getPathForView('tasks')} element={<TasksRoute {...tasksRouteProps} />} />
      <Route path={getPathForView('diaries')} element={<DiariesRoute {...diariesRouteProps} />} />
      <Route path={getPathForView('feed')} element={<FeedRoute {...feedRouteProps} />} />
      <Route path={getPathForView('messages')} element={<MessagesRoute {...messagesRouteProps} />} />
      <Route path={getPathForView('moderation')} element={<ModerationPage {...adminRouteProps} />} />
      <Route path={getPathForView('adminAiModels')} element={<AdminAiModelsPage {...adminRouteProps} />} />
      <Route path={getPathForView('adminAiUsage')} element={<AdminAiUsagePage {...adminRouteProps} />} />
      <Route path={getPathForView('adminAiAccess')} element={<AdminAiAccessPage {...adminRouteProps} />} />
      <Route path={getPathForView('adminSettings')} element={<AdminSettingsPage {...adminRouteProps} />} />
      {Object.entries(MOVED_VIEW_PATHS).map(([path, view]) => (
        <Route key={path} path={path} element={<Redirect to={getPathForView(view)} replace />} />
      ))}
      <Route path={getPathForView('memoir')} element={<MemoirRoute {...memoirRouteProps} />} />
      <Route path={getPathForView('memoirSimple')} element={<SimpleMemoirRoute {...memoirRouteProps} />} />
      <Route path={getPathForView('stats')} element={<StatsRoute {...statsRouteProps} />} />
      <Route path={getPathForView('review')} element={<ReviewRoute {...reviewRouteProps} />} />
      <Route path={getPathForView('life')} element={<LifeRoute {...lifeRouteProps} />} />
      <Route path={getLifeSetupPath()} element={<LifeRoute {...lifeRouteProps} setup />} />
      <Route path={getLifeCheckInPath()} element={<LifeRoute {...lifeRouteProps} checkIn />} />
      <Route path={getLifeImportPath()} element={<LifeRoute {...lifeRouteProps} spreadsheet />} />
      <Route path={getLifeGoalsPath()} element={<LifeRoute {...lifeRouteProps} goals />} />
      <Route path={getLifeDashboardPath()} element={<LifeRoute {...lifeRouteProps} dashboard />} />
      <Route path={getLifeScoresPath()} element={<LifeRoute {...lifeRouteProps} scores />} />
      <Route path={getLifeCorrelationsPath()} element={<LifeRoute {...lifeRouteProps} correlations />} />
      <Route path={getLifeTimelinePath()} element={<LifeRoute {...lifeRouteProps} timeline />} />
      <Route path={getLifeOutlookPath()} element={<LifeRoute {...lifeRouteProps} outlook />} />
      <Route path={`${getPathForView('life')}/:areaId`} element={<LifeRoute {...lifeRouteProps} />} />
      <Route path={getPathForView('recycleBin')} element={<RecycleBinRoute {...recycleBinRouteProps} />} />
      <Route path={getPathForView('importExport')} element={<ImportExportRoute {...importExportRouteProps} />} />
      <Route path={getPathForView('journal')} element={<JournalRoute {...journalRouteProps} />} />
      <Route path="*" element={<Redirect to={getPathForView('journal')} replace />} />
    </Routes>
  );
}

export default AuthenticatedRoutes;
