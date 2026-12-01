import type { TranslationFunction } from '../../types';
import type { AnnouncementKind } from './announcementText';
import './AppStatus.css';

interface AnnouncementBannerProps {
  readonly kind: AnnouncementKind;
  readonly label: string;
  /** Plain text, shown as written: line breaks kept, never read as markup. */
  readonly text: string;
  /** More of the app's own words, before `text`. */
  readonly detail?: string;
  readonly icon: string;
  readonly theme?: 'light' | 'dark';
  /** Offers a button to dismiss it. */
  readonly onDismiss?: () => void;
  /** Shown as a preview while an admin types: not a live region, so a screen reader does not read each change. */
  readonly preview?: boolean;
  readonly t: TranslationFunction;
}

/**
 * A banner at the top of the signed-in app: the admin's announcement (info or warning, dismissible) or read-only
 * maintenance. A polite live region (`role="status"`), so a screen reader says it once it appears.
 */
export default function AnnouncementBanner({ kind, label, text, detail, icon, theme = 'dark', onDismiss, preview = false, t }: AnnouncementBannerProps) {
  return (
    <div role={preview ? undefined : 'status'} className={`app-banner ${kind} ${theme}`}>
      <span className={`codicon codicon-${icon}`} aria-hidden="true" />
      <div className="app-banner-text">
        <p className="app-banner-label">{label}</p>
        {detail && <p>{detail}</p>}
        {text && <p className="app-banner-message">{text}</p>}
      </div>
      {onDismiss && (
        <button type="button" className="app-banner-dismiss" aria-label={t('announcementDismiss')} onClick={onDismiss}>
          <span className="codicon codicon-close" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
