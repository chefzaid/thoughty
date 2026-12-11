import { useCallback, useMemo, useState, type ReactNode } from 'react';
import './NavMenu.css';
import { ADMIN_VIEWS, getPublicPathForView, type ViewType } from '../../types';
import NavGroup from './NavGroup';
import { buildNavGroups, type NavGroupId } from './navGroups';
import PrivacyBlurButton from '../PrivacyBlur/PrivacyBlurButton';
import type { PrivacyBlurState } from '../PrivacyBlur/usePrivacyBlur';
import QuickCaptureButton from '../QuickCapture/QuickCaptureButton';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import { useQuietMode } from '../QuietMode/quietMode';
import { useDisplayLanguage } from '../../contexts/displayLanguage';
import { pluralPhrase } from '../../utils/pluralPhrase';

interface NavMenuProps {
    readonly currentView: ViewType;
    readonly onViewChange: (view: ViewType) => void;
    readonly theme?: 'light' | 'dark';
    readonly name?: string;
    readonly avatarUrl?: string;
    readonly isEmailVerified?: boolean;
    /** Offers the Admin area (moderation and the AI pages) to an admin alone (the API refuses anyone else). */
    readonly isAdmin?: boolean;
    readonly t: (key: string, params?: Record<string, string | number>) => string;
    readonly onLogout?: () => void;
    /** The privacy blur its button toggles, beside the profile. */
    readonly privacyBlur?: PrivacyBlurState;
    /** Quick capture, which its button opens, beside the privacy blur. */
    readonly quickCapture?: { readonly isOpen: boolean; readonly open: () => void };
    /** The notifications bell, first among the buttons beside the profile. */
    readonly notifications?: ReactNode;
    /** Unread messages, counted beside Messages (a dot alone in quiet mode). */
    readonly unreadMessages?: number;
    /** The writer turned Life tracking on in Profile; offered while the server has it on too. */
    readonly lifeTracking?: boolean;
}

function NavMenu({ currentView, onViewChange, theme, name, avatarUrl, isEmailVerified, isAdmin = false, t, onLogout, privacyBlur, quickCapture, notifications, unreadMessages = 0, lifeTracking = false }: NavMenuProps) {
    const isLight = theme === 'light';
    const displayName = name || t('user');
    const initial = displayName.charAt(0).toUpperCase();
    // The feed and messages are left out while public sharing is switched off
    const publicSharing = useFeatureFlag('publicSharing');
    const lifeErp = useFeatureFlag('lifeErp');
    const quiet = useQuietMode();
    const language = useDisplayLanguage();
    const groups = useMemo(() => {
        const badges = unreadMessages > 0
            ? {
                messages: quiet
                    ? { text: '', label: t('messagesNavUnreadQuiet') }
                    : { text: unreadMessages.toLocaleString(language), label: pluralPhrase(t, 'messagesNavUnread', unreadMessages, language) },
            }
            : {};
        const hidden: ViewType[] = [
            ...(publicSharing ? [] : ['feed', 'messages'] as const),
            ...(lifeErp && lifeTracking ? [] : ['life'] as const),
            ...(isAdmin ? [] : ADMIN_VIEWS),
        ];
        return buildNavGroups(t, hidden, badges);
    }, [isAdmin, language, lifeErp, lifeTracking, publicSharing, quiet, t, unreadMessages]);
    const [openGroup, setOpenGroup] = useState<NavGroupId | null>(null);
    const closeGroup = useCallback(() => setOpenGroup(null), []);
    const selectView = useCallback((view: ViewType) => {
        setOpenGroup(null);
        onViewChange(view);
    }, [onViewChange]);

    return (
        <nav className={`nav-menu ${isLight ? 'light' : 'dark'}${groups.some((group) => group.id === 'admin') ? ' with-admin' : ''}`}>
            {/* Logo and app name: back to the journal */}
            <button type="button" className="nav-brand" onClick={() => selectView('journal')} aria-label={t('navBrandHome')}>
                <img src="/thoughty-logo.svg" alt="" className="brand-logo" />
                <span className="brand-name">Thoughty</span>
            </button>

            {/* The pages, grouped */}
            <div className="nav-items">
                {groups.map((group) => (
                    <NavGroup
                        key={group.id}
                        label={group.label}
                        icon={group.icon}
                        items={group.items}
                        currentView={currentView}
                        isOpen={openGroup === group.id}
                        onToggle={() => setOpenGroup((open) => (open === group.id ? null : group.id))}
                        onClose={closeGroup}
                        onSelect={selectView}
                    />
                ))}
            </div>

            {/* User Profile Section */}
            <div className="nav-user-section">
                {notifications}
                {quickCapture && (
                    <QuickCaptureButton isOpen={quickCapture.isOpen} onOpen={quickCapture.open} className="nav-icon-btn nav-capture-btn" t={t} />
                )}
                {privacyBlur && <PrivacyBlurButton privacyBlur={privacyBlur} className="nav-icon-btn nav-privacy-btn" t={t} />}
                {/* The help centre, a public page in the writer's language */}
                <a href={getPublicPathForView('help', language)} className="nav-icon-btn nav-help-btn" title={t('helpCenterTitle')} aria-label={t('helpNav')}>
                    <span className="codicon codicon-question" aria-hidden="true" />
                </a>
                <button type="button"
                    className={`nav-profile-btn ${currentView === 'profile' ? 'active' : ''}`}
                    onClick={() => onViewChange('profile')}
                    title={t('profile')}
                >
                    <span className={`profile-avatar ${avatarUrl ? 'has-image' : ''}`}>
                        {avatarUrl ? (
                            <img src={avatarUrl} alt={displayName} className="profile-avatar-img" />
                        ) : (
                            initial
                        )}
                    </span>
                    <span className="profile-name" title={displayName}>{displayName}</span>
                    {isEmailVerified && (
                        <span className="verified-badge compact" title={t('verifiedAccount')} aria-label={t('verifiedAccount')}>
                            ✓
                        </span>
                    )}
                </button>
                {onLogout && (
                    <button type="button"
                        className="nav-icon-btn nav-logout-btn"
                        onClick={onLogout}
                        title={t('logout')}
                        aria-label={t('logout')}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                    </button>
                )}
            </div>
        </nav>
    );
}

export default NavMenu;
