import { lazy, Suspense, type ReactNode } from 'react';

import LoadingSpinner from './components/LoadingSpinner/LoadingSpinner';
import { DiaryAiContext } from './components/DiaryAi/diaryAiScope';
import AiConsentDialog from './components/DiaryAi/AiConsentDialog';
import { AiConsentContext } from './components/DiaryAi/aiConsentContext';
import NotificationsMenu from './components/Notifications/NotificationsMenu';
import { useUnreadMessages } from './components/Messages/useMessages';
import RealtimeProvider from './components/Realtime/RealtimeProvider';
import AppStatusBanners from './components/AppStatus/AppStatusBanners';
import { useAppStatus } from './components/AppStatus/useAppStatus';
import { useSharedDiaryRealtime } from './components/SharedDiaries/useSharedDiaryRealtime';
import IntroPage from './components/IntroPage/IntroPage';
import { DisplayLanguageContext } from './contexts/displayLanguage';
import { useAppShellModel, type AppShellModel } from './hooks/useAppShellModel';
import PublicAppLayout from './routes/PublicAppLayout';
import Redirect from './routes/Redirect';
import { getPathForView, getPublicPathForView, type TranslationFunction } from './types';

const AboutPage = lazy(() => import('./components/AboutPage/AboutPage'));
const AuthPage = lazy(() => import('./components/AuthPage/AuthPage'));
const BlogPage = lazy(() => import('./components/BlogPage/BlogPage'));
const ContactPage = lazy(() => import('./components/ContactPage/ContactPage'));
const FeedbackPage = lazy(() => import('./components/FeedbackPage/FeedbackPage'));
const HelpCentrePage = lazy(() => import('./components/HelpCentre/HelpCentrePage'));
const MemoirQuestionsPage = lazy(() => import('./components/PublicLibrary/MemoirQuestionsPage'));
const JournalTemplatesPage = lazy(() => import('./components/PublicLibrary/JournalTemplatesPage'));
const ComparePage = lazy(() => import('./components/PublicLibrary/ComparePage'));
const LegalPage = lazy(() => import('./components/LegalPage/LegalPage'));
const VerifyEmailPage = lazy(() => import('./components/VerifyEmailPage/VerifyEmailPage'));
const CompleteSignUpPage = lazy(() => import('./components/CompleteSignUpPage/CompleteSignUpPage'));
const ResetPasswordPage = lazy(() => import('./components/ResetPasswordPage/ResetPasswordPage'));
const UnsubscribePage = lazy(() => import('./components/UnsubscribePage/UnsubscribePage'));
const SessionUnreachablePage = lazy(() => import('./components/SessionUnreachable/SessionUnreachablePage'));
const AddEmailPage = lazy(() => import('./components/AddEmailPage/AddEmailPage'));
const AuthenticatedAppLayout = lazy(() => import('./routes/AuthenticatedAppLayout'));
const AuthenticatedRoutes = lazy(() => import('./routes/AuthenticatedRoutes'));

function renderLazy(children: ReactNode) {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      {children}
    </Suspense>
  );
}

interface SignedInLayoutProps {
  layoutProps: AppShellModel['authenticatedLayoutProps'];
  children: ReactNode;
}

/**
 * The signed-in layout, with the notifications bell and the count of unread messages in its navigation, and the
 * banners of read-only maintenance and the admin's announcement; a change pushed for a diary shared with the writer
 * reads the journal again.
 */
function SignedInLayoutContent({ layoutProps, children }: Readonly<SignedInLayoutProps>) {
  const unreadMessages = useUnreadMessages();
  const appStatus = useAppStatus();
  useSharedDiaryRealtime();
  const { config, t } = layoutProps;
  return (
    <AuthenticatedAppLayout
      {...layoutProps}
      notifications={<NotificationsMenu language={config.language} t={t} />}
      unreadMessages={unreadMessages}
      statusBanners={<AppStatusBanners {...appStatus} language={config.language} theme={config.theme === 'light' ? 'light' : 'dark'} t={t} />}
    >
      {children}
    </AuthenticatedAppLayout>
  );
}

/** The signed-in app, kept up to date by the real-time socket while it is open. */
function SignedInLayout(props: Readonly<SignedInLayoutProps>) {
  return (
    <RealtimeProvider>
      <SignedInLayoutContent {...props} />
    </RealtimeProvider>
  );
}

function AppShellScreens({
  authLoading,
  isAuthenticated,
  currentView,
  landingView,
  publicView,
  authPageProps,
  aboutPageProps,
  blogPageProps,
  contactPageProps,
  feedbackPageProps,
  helpCentrePageProps,
  memoirQuestionsPageProps,
  journalTemplatesPageProps,
  comparePageProps,
  legalPageProps,
  verifyEmailPageProps,
  completeSignUpPageProps,
  resetPasswordPageProps,
  unsubscribePageProps,
  authenticatedLayoutProps,
  authenticatedRoutesProps,
  introPageProps,
  sessionUnreachablePageProps,
  addEmailPageProps,
  diaries,
  aiConsent,
  visitorPreferences,
  preferredLanguage,
}: Readonly<AppShellModel>) {
  const renderPublic = (children: ReactNode, t: TranslationFunction) => (
    <PublicAppLayout t={t} visitorPreferences={visitorPreferences} preferredLanguage={preferredLanguage}>{children}</PublicAppLayout>
  );

  if (authLoading) {
    return <LoadingSpinner />;
  }

  if (publicView === 'about') {
    return renderPublic(renderLazy(<AboutPage {...aboutPageProps} />), aboutPageProps.t);
  }

  if (publicView === 'blog') {
    return renderPublic(renderLazy(<BlogPage {...blogPageProps} />), blogPageProps.t);
  }

  if (publicView === 'contact') {
    return renderPublic(renderLazy(<ContactPage {...contactPageProps} />), contactPageProps.t);
  }

  if (publicView === 'feedback') {
    return renderPublic(renderLazy(<FeedbackPage {...feedbackPageProps} />), feedbackPageProps.t);
  }

  if (publicView === 'help') {
    return renderPublic(renderLazy(<HelpCentrePage {...helpCentrePageProps} />), helpCentrePageProps.t);
  }

  if (publicView === 'memoirQuestions') {
    return renderPublic(renderLazy(<MemoirQuestionsPage {...memoirQuestionsPageProps} />), memoirQuestionsPageProps.t);
  }

  if (publicView === 'journalTemplates') {
    return renderPublic(renderLazy(<JournalTemplatesPage {...journalTemplatesPageProps} />), journalTemplatesPageProps.t);
  }

  if (publicView === 'compareDayOne' || publicView === 'compareStoryworth' || publicView === 'compareRosebud') {
    const targetMap = { compareDayOne: 'dayOne', compareStoryworth: 'storyworth', compareRosebud: 'rosebud' } as const;
    return renderPublic(renderLazy(<ComparePage {...comparePageProps} target={targetMap[publicView]} />), comparePageProps.t);
  }

  if (publicView === 'privacy' || publicView === 'terms') {
    return renderPublic(renderLazy(<LegalPage {...legalPageProps} page={publicView} />), legalPageProps.t);
  }

  if (publicView === 'verifyEmail') {
    return renderPublic(renderLazy(<VerifyEmailPage {...verifyEmailPageProps} />), verifyEmailPageProps.t);
  }

  if (publicView === 'completeSignUp') {
    return renderPublic(renderLazy(<CompleteSignUpPage {...completeSignUpPageProps} />), completeSignUpPageProps.t);
  }

  if (publicView === 'resetPassword') {
    return renderPublic(renderLazy(<ResetPasswordPage {...resetPasswordPageProps} />), resetPasswordPageProps.t);
  }

  if (publicView === 'unsubscribe') {
    return renderPublic(renderLazy(<UnsubscribePage {...unsubscribePageProps} />), unsubscribePageProps.t);
  }

  // The presentation page stays the entry point for everyone; signed-in visitors open the journal from it.
  if (publicView === 'intro') {
    return renderPublic(<IntroPage {...introPageProps} />, introPageProps.t);
  }

  if (!isAuthenticated) {
    // Signed in, but Thoughty could not say as whom yet: not a sign-in page for a writer who is signed in
    if (sessionUnreachablePageProps) {
      return renderPublic(renderLazy(<SessionUnreachablePage {...sessionUnreachablePageProps} />), sessionUnreachablePageProps.t);
    }

    if (!publicView) {
      return <Redirect to={getPublicPathForView('intro')} replace />;
    }

    return renderPublic(renderLazy(<AuthPage {...authPageProps} />), authPageProps.t);
  }

  // An account without an email address gives one first
  if (addEmailPageProps) {
    return renderPublic(renderLazy(<AddEmailPage {...addEmailPageProps} />), addEmailPageProps.t);
  }

  // Signing in lands in the journal, or in simple memoir mode once the settings say so
  if (!currentView) {
    return landingView ? <Redirect to={getPathForView(landingView)} replace /> : <LoadingSpinner />;
  }

  return renderLazy(
    <DiaryAiContext.Provider value={diaries}>
      <AiConsentContext.Provider value={aiConsent.requestConsent}>
        <SignedInLayout layoutProps={authenticatedLayoutProps}>
          <AuthenticatedRoutes {...authenticatedRoutesProps} />
        </SignedInLayout>
        <AiConsentDialog
          request={aiConsent.request}
          config={authenticatedLayoutProps.config}
          onAnswer={aiConsent.answer}
          t={authenticatedLayoutProps.t}
        />
      </AiConsentContext.Provider>
    </DiaryAiContext.Provider>,
  );
}

function AppShell() {
  const model = useAppShellModel();
  return (
    <DisplayLanguageContext.Provider value={model.displayLanguage}>
      <AppShellScreens {...model} />
    </DisplayLanguageContext.Provider>
  );
}

export default AppShell;
