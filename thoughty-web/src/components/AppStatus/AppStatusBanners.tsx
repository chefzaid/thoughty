import type { TranslationFunction } from '../../types';
import AnnouncementBanner from './AnnouncementBanner';
import { announcementText } from './announcementText';
import type { AppStatusState } from './useAppStatus';

interface AppStatusBannersProps extends AppStatusState {
  readonly language?: string;
  readonly theme?: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/** Read-only maintenance (with the admin's message), then the announcement the writer has not dismissed. */
export default function AppStatusBanners({ maintenance, announcement, dismiss, language, theme, t }: AppStatusBannersProps) {
  if (!maintenance && !announcement) return null;
  return (
    <>
      {maintenance && (
        <AnnouncementBanner
          kind="warning"
          icon="lock"
          label={t('maintenanceBannerTitle')}
          detail={t('maintenanceBannerDetail')}
          text={maintenance.message ?? ''}
          theme={theme}
          t={t}
        />
      )}
      {announcement && (
        <AnnouncementBanner
          kind={announcement.severity}
          icon={announcement.severity === 'warning' ? 'warning' : 'megaphone'}
          label={t(`announcementLabel_${announcement.severity}`)}
          text={announcementText(announcement, language)}
          theme={theme}
          onDismiss={() => dismiss(announcement.id)}
          t={t}
        />
      )}
    </>
  );
}
