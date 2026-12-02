import type { TranslationFunction } from '../../types';
import { publicBlockedTitle } from '../../utils/entryVisibility';

interface DiaryVisibilityFieldProps {
    readonly visibility: 'public' | 'private';
    readonly onChange: (visibility: 'public' | 'private') => void;
    /** While public sharing is off a diary's default can be made private, not public. */
    readonly publicSharing: boolean;
    /** Out of the public feed (ADR 0028), likewise; true unless said otherwise. */
    readonly publicFeed?: boolean;
    readonly t: TranslationFunction;
}

/** A diary's default visibility for its new entries: a switch between private and public. */
export default function DiaryVisibilityField({ visibility, onChange, publicSharing, publicFeed = true, t }: DiaryVisibilityFieldProps) {
    const isPublic = visibility === 'public';
    const blocked = isPublic ? null : publicBlockedTitle(publicSharing, publicFeed, t);
    return (
        <div className="visibility-section">
            <span className="visibility-label">{t('defaultVisibility')}</span>
            <div className="visibility-toggle">
                <span className={`toggle-label ${isPublic ? '' : 'active'}`}>{t('private')}</span>
                <button
                    type="button"
                    className={`toggle-switch ${isPublic ? 'public' : 'private'}`}
                    onClick={() => onChange(isPublic ? 'private' : 'public')}
                    disabled={blocked !== null}
                    aria-label={t('diaryVisibilityToggle')}
                    title={blocked ?? t('visibilityOverrideHint')}
                >
                    <span className={`toggle-thumb ${isPublic ? 'on' : 'off'}`} />
                </button>
                <span className={`toggle-label ${isPublic ? 'active' : ''}`}>{t('public')}</span>
            </div>
        </div>
    );
}
