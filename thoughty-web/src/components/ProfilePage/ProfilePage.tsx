import { useState, useEffect, useRef, type ChangeEvent, type ComponentProps } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import ProfilePictureEditor from '../ProfilePictureEditor/ProfilePictureEditor';
import './ProfilePage.css';

// Import section components
import PageHeader from '../PageHeader/PageHeader';
import ProfileHeaderCard from './ProfileHeaderCard';
import PersonalSection from './PersonalSection';
import AppearanceSection from './AppearanceSection';
import AISection from './AISection';
import FeatureOffSection from './FeatureOffSection';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import CloudProvidersSection from './CloudProvidersSection';
import ProfileActions from './ProfileActions';
import DataPrivacySection from './DataPrivacySection';
import AccessTokensSection from './AccessTokensSection';
import SubscriptionSection from './SubscriptionSection';
import PublicEntriesSection from './PublicEntriesSection';
import AchievementsSection from './AchievementsSection';
import LifeErasSection from '../LifeEras/LifeErasSection';
import TimeCalendarSection from './TimeCalendarSection';
import OnThisDayEmailSection from '../OnThisDayEmail/OnThisDayEmailSection';
import MonthlyRecapEmailSection from '../MonthlyRecapEmail/MonthlyRecapEmailSection';
import WritingReminderEmailSection from '../WritingReminderEmail/WritingReminderEmailSection';
import WritingReminderDeviceSection from '../WritingReminderEmail/WritingReminderDeviceSection';
import YearReviewEmailSection from '../YearReviewEmail/YearReviewEmailSection';
import type { Diary } from '../../types';
import { resolveLanguage } from '../../utils/language';
import { useTransientMessage } from '../../hooks/useTransientMessage';
import AutoDismiss from '../AutoDismiss/AutoDismiss';
import { useQuietMode } from '../QuietMode/quietMode';

// Import types and utilities
import type { 
  TranslationFunction, 
  ProfileConfig, 
  ProfileUser, 
  ProfileStats 
} from './types';
import { 
  mergeUserProfileDefaults, 
  validatePasswordChange, 
  validateDeleteAccount, 
  isValidImageFile 
} from './types';

interface ProfilePageProps {
  readonly config: ProfileConfig;
  /** Resolves whether the settings were saved; the app says itself when they were not. */
  readonly onUpdateConfig: (config: ProfileConfig) => Promise<boolean>;
  readonly onDownloadData: () => Promise<boolean>;
  readonly onBack: () => void;
  readonly t: TranslationFunction;
  readonly stats?: ProfileStats;
  /** The writer's diaries, for the diary the opt-in emails read. */
  readonly diaries?: readonly Diary[];
}

const NO_DIARIES: readonly Diary[] = [];

type FormSubmitHandler = NonNullable<ComponentProps<'form'>['onSubmit']>;

function ProfilePage({ config, onUpdateConfig, onDownloadData, onBack, t, stats, diaries = NO_DIARIES }: ProfilePageProps) {
  const { user, changePassword, deleteAccount } = useAuth();
  // Quiet mode, once saved, leaves out karma and badges
  const quiet = useQuietMode();
  // A switched-off feature's settings are kept, and the section says so instead of showing them
  const aiOn = useFeatureFlag('ai');
  const cloudSyncOn = useFeatureFlag('cloudSync');
  const sharingOn = useFeatureFlag('publicSharing');
  const [localConfig, setLocalConfig] = useState<ProfileConfig>(config);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmNewPassword, setConfirmNewPassword] = useState<string>('');
  const [passwordError, setPasswordError] = useState<string>('');
  const [passwordSuccess, setPasswordSuccess] = useState<string>('');
  const [changingPassword, setChangingPassword] = useState<boolean>(false);

  // Profile picture state
  const [uploadingPicture, setUploadingPicture] = useState<boolean>(false);
  const [showPictureEditor, setShowPictureEditor] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Save success toast
  const saveToast = useTransientMessage();

  // Delete account state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState<string>('');
  const [deletePassword, setDeletePassword] = useState<string>('');
  const [deletingAccount, setDeletingAccount] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string>('');

  const handleDeleteAccountAction = async (): Promise<void> => {
    setDeleteError('');

    const validationError = validateDeleteAccount({ 
      deleteConfirmText, 
      user: user as ProfileUser | null, 
      deletePassword, 
      t 
    });
    if (validationError) {
      setDeleteError(validationError);
      return;
    }

    setDeletingAccount(true);
    const result = await deleteAccount(deletePassword);
    setDeletingAccount(false);

    if (!result.success) {
      setDeleteError(t(result.error || 'deleteAccountFailed'));
    }
  };

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  useEffect(() => {
    if (!user) return;
    setLocalConfig((prev) => mergeUserProfileDefaults(prev, user as ProfileUser));
  }, [user]);

  const handlePasswordChangeAction: FormSubmitHandler = (event) => {
    event.preventDefault();
    void (async () => {
      setPasswordError('');
      setPasswordSuccess('');

      const validationError = validatePasswordChange({
        currentPassword,
        newPassword,
        confirmNewPassword,
        t
      });
      if (validationError) {
        setPasswordError(validationError);
        return;
      }

      setChangingPassword(true);
      const result = await changePassword(currentPassword, newPassword);
      setChangingPassword(false);

      if (result.success) {
        setPasswordSuccess(t('passwordChangeSuccess'));
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
      } else {
        setPasswordError(t(result.error || 'passwordChangeFailed'));
      }
    })();
  };

  const handlePictureUpload = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    if (!file || !isValidImageFile(file)) return;

    setUploadingPicture(true);

    const reader = new FileReader();
    reader.onloadend = () => {
      setLocalConfig((prev) => ({ ...prev, avatarUrl: reader.result as string }));
      setUploadingPicture(false);
    };
    reader.onerror = () => {
      setUploadingPicture(false);
    };
    reader.readAsDataURL(file);
  };

  const handlePictureSave = (dataUrl: string): void => {
    setLocalConfig((prev) => ({ ...prev, avatarUrl: dataUrl }));
  };

  const triggerPictureUpload = (): void => {
    setShowPictureEditor(true);
  };

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement> | { target: { name: string; value: string } }
  ): void => {
    const { name, value } = e.target;
    if (name === 'readDates' || name === 'highContrast' || name === 'streakCard' || name === 'quietMode' || name === 'comfortReads' || name === 'entryLocation' || name === 'lifeTracking') {
      setLocalConfig({ ...localConfig, [name]: value === 'true' });
    } else {
      setLocalConfig({ ...localConfig, [name]: value });
    }
  };

  const handleThemeToggle = (): void => {
    setLocalConfig({
      ...localConfig,
      theme: localConfig.theme === 'dark' ? 'light' : 'dark'
    });
  };

  const handleSave = (): void => {
    void (async () => {
      if (await onUpdateConfig(localConfig)) {
        saveToast.show();
      }
    })();
  };

  const isLight = localConfig.theme === 'light';
  const isDark = !isLight;
  const isLocalAuth = (user as ProfileUser | null)?.authProvider === 'local';
  const initial = (localConfig.name || 'User').charAt(0).toUpperCase();
  const memberSince = stats?.firstEntryYear || new Date().getFullYear();

  return (
    <div className={`profile-page ${isDark ? 'dark' : 'light'}`}>
      <ProfilePictureEditor
        isOpen={showPictureEditor}
        onClose={() => setShowPictureEditor(false)}
        onSave={handlePictureSave}
        t={t}
        isDark={isDark}
      />

      <PageHeader title={t('profile')} back={{ label: t('back'), onClick: onBack }} theme={isDark ? 'dark' : 'light'} />

      <ProfileHeaderCard
        localConfig={localConfig}
        user={user as ProfileUser | null}
        initial={initial}
        memberSince={memberSince}
        t={t}
        triggerPictureUpload={triggerPictureUpload}
        fileInputRef={fileInputRef}
        handlePictureUpload={handlePictureUpload}
        uploadingPicture={uploadingPicture}
      />

      {!quiet && <AchievementsSection t={t} />}

      <div className="profile-two-column">
        <PersonalSection
          localConfig={localConfig}
          handleChange={handleChange}
          setLocalConfig={setLocalConfig}
          isDark={isDark}
          t={t}
        />

        <DataPrivacySection
          t={t}
          isDark={isDark}
          onDownloadData={onDownloadData}
          showDeleteConfirm={showDeleteConfirm}
          setShowDeleteConfirm={setShowDeleteConfirm}
          deleteConfirmText={deleteConfirmText}
          setDeleteConfirmText={setDeleteConfirmText}
          deletePassword={deletePassword}
          setDeletePassword={setDeletePassword}
          deleteError={deleteError}
          setDeleteError={setDeleteError}
          deletingAccount={deletingAccount}
          handleDeleteAccount={handleDeleteAccountAction}
          isLocalAuth={isLocalAuth}
          handlePasswordChange={isLocalAuth ? handlePasswordChangeAction : undefined}
          currentPassword={currentPassword}
          setCurrentPassword={setCurrentPassword}
          newPassword={newPassword}
          setNewPassword={setNewPassword}
          confirmNewPassword={confirmNewPassword}
          setConfirmNewPassword={setConfirmNewPassword}
          passwordError={passwordError}
          passwordSuccess={passwordSuccess}
          changingPassword={changingPassword}
        />
      </div>

      {sharingOn ? (
        <PublicEntriesSection
          defaultCommentPolicy={localConfig.defaultCommentPolicy}
          handleChange={handleChange}
          isDark={isDark}
          language={resolveLanguage(config.language)}
          t={t}
        />
      ) : (
        <FeatureOffSection title={t('publicEntriesSettings')} message="featureOffPublicSharing" isDark={isDark} t={t} />
      )}

      <TimeCalendarSection isDark={isDark} language={resolveLanguage(config.language)} t={t} />

      <LifeErasSection lifeTracking={Boolean(config.lifeTracking)} isDark={isDark} language={resolveLanguage(config.language)} t={t} />

      <OnThisDayEmailSection diaries={diaries} isDark={isDark} language={resolveLanguage(config.language)} t={t} />

      <MonthlyRecapEmailSection diaries={diaries} isDark={isDark} language={resolveLanguage(config.language)} t={t} />

      <YearReviewEmailSection diaries={diaries} isDark={isDark} language={resolveLanguage(config.language)} t={t} />

      <WritingReminderEmailSection diaries={diaries} isDark={isDark} language={resolveLanguage(config.language)} t={t} />

      <WritingReminderDeviceSection isDark={isDark} language={resolveLanguage(config.language)} t={t} />

      <AppearanceSection
        localConfig={localConfig}
        handleChange={handleChange}
        handleThemeToggle={handleThemeToggle}
        isDark={isDark}
        isLight={isLight}
        t={t}
      />

      {aiOn ? (
        <AISection
          localConfig={localConfig}
          handleChange={handleChange}
          language={resolveLanguage(config.language)}
          t={t}
        />
      ) : (
        <FeatureOffSection title={t('aiConfiguration')} message="featureOffAi" isDark={isDark} t={t} />
      )}

      {cloudSyncOn ? (
        <CloudProvidersSection
          t={t}
          isDark={isDark}
        />
      ) : (
        <FeatureOffSection title={t('cloudProviders')} message="featureOffCloudSync" isDark={isDark} t={t} />
      )}

      <AccessTokensSection isDark={isDark} t={t} />

      <SubscriptionSection
        localConfig={localConfig}
        handleChange={handleChange}
        isDark={isDark}
        t={t}
      />

      <ProfileActions onBack={onBack} handleSave={handleSave} t={t} />

      <AutoDismiss message={saveToast} durationMs={3000}>
        <div className="profile-save-toast" role="status">{t('settingsSaved')}</div>
      </AutoDismiss>
    </div>
  );
}

export default ProfilePage;
