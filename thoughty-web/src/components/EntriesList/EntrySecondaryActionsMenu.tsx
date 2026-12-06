import { useCallback, useEffect, useRef, useState as useLocalState } from 'react';
import type { TranslationFunction as TranslationFn } from '../../types';
import {
    IconActionButton,
    MenuActionButton,
} from './EntryActionPrimitives';
import useDismissibleMenu from './useDismissibleMenu';
import PrintIcon from '../PrintSheet/PrintIcon';
import RereadIcon from '../RereadReminder/RereadIcon';
import type { EntryLockMenuAction } from '../ContentLock/useEntryLockAction';
import type { EntryLifeEventMenuAction } from '../Life/useEntryLifeEventAction';
import VisibilityIcon from '../VisibilityIcon/VisibilityIcon';

interface EntrySecondaryActionsMenuProps {
    isDark: boolean;
    entryPermalink?: string;
    archiveActionLabel: string;
    isArchived: boolean;
    showHistory: boolean;
    onShareEntry?: () => Promise<void>;
    onShareImage?: () => void;
    /** Opens the dialog that makes private share links for this entry. */
    onSharePrivately?: () => void;
    /** Opens the dialog that chooses the approved followers who read this entry. */
    onShareWithSelected?: () => void;
    /** Opens the dialog that prints this entry. */
    onPrint?: () => void;
    /** Opens the dialog that asks on which day to reread this entry. */
    onRemindToReread?: () => void;
    onToggleHistory?: () => Promise<void>;
    onSummarize?: () => void;
    /** Copies the entry's text, tags and format into the new entry form. */
    onUseAsStartingPoint?: () => void;
    /** Opens the dialog that moves this entry to another diary. */
    onMoveToDiary?: () => void;
    /** Opens the dialog that shows this entry in other diaries besides its home (ADR 0027). */
    onAlsoIn?: () => void;
    /** Left out for an entry the reader only reads (another member's, shown in a shared diary by its writer). */
    onToggleArchived?: () => void;
    /** Locks the entry behind the PIN, or removes its lock. */
    lockAction?: EntryLockMenuAction;
    /** Marks the entry as a life event, or changes its mark (Life tracking on). */
    lifeEventAction?: EntryLifeEventMenuAction;
    onDelete?: () => void;
    t: TranslationFn;
}

export default function EntrySecondaryActionsMenu({
    isDark,
    entryPermalink,
    archiveActionLabel,
    isArchived,
    showHistory,
    onShareEntry,
    onShareImage,
    onSharePrivately,
    onShareWithSelected,
    onPrint,
    onRemindToReread,
    onToggleHistory,
    onSummarize,
    onUseAsStartingPoint,
    onMoveToDiary,
    onAlsoIn,
    onToggleArchived,
    lockAction,
    lifeEventAction,
    onDelete,
    t,
}: Readonly<EntrySecondaryActionsMenuProps>) {
    const [menuOpen, setMenuOpen] = useLocalState(false);
    const [shareReady, setShareReady] = useLocalState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const shareReadyTimeoutRef = useRef<number | null>(null);
    const secondaryActionClass = isDark
        ? 'text-gray-200 hover:bg-gray-700'
        : 'text-gray-700 hover:bg-gray-100';
    const destructiveSecondaryActionClass = isDark
        ? 'text-red-300 hover:bg-red-500/10'
        : 'text-red-600 hover:bg-red-50';

    let menuButtonClass = 'text-gray-500 hover:text-gray-300 hover:bg-gray-500/10';

    if (menuOpen) {
        menuButtonClass = `${isDark ? 'text-sky-400' : 'text-sky-700'} bg-sky-500/10`;
    } else if (shareReady) {
        menuButtonClass = `${isDark ? 'text-green-400' : 'text-green-700'} hover:bg-green-500/10`;
    }

    const closeMenu = useCallback(() => {
        setMenuOpen(false);
    }, [setMenuOpen]);

    // The menu item disappears with the menu, so a dialog it opens returns focus to the menu button.
    const closeMenuForDialog = useCallback(() => {
        triggerRef.current?.focus();
        closeMenu();
    }, [closeMenu]);

    useDismissibleMenu(menuOpen, menuRef, closeMenu);

    useEffect(() => () => {
        if (shareReadyTimeoutRef.current !== null) {
            globalThis.clearTimeout(shareReadyTimeoutRef.current);
        }
    }, []);

    const toggleMenu = useCallback(() => {
        setMenuOpen((current) => !current);
    }, [setMenuOpen]);

    const handleShare = useCallback(async () => {
        if (!onShareEntry) {
            return;
        }

        await onShareEntry();
        setShareReady(true);
        if (shareReadyTimeoutRef.current !== null) {
            globalThis.clearTimeout(shareReadyTimeoutRef.current);
        }
        shareReadyTimeoutRef.current = globalThis.setTimeout(() => {
            setShareReady(false);
            shareReadyTimeoutRef.current = null;
        }, 2000);
    }, [onShareEntry, setShareReady]);

    const handleToggleHistory = useCallback(async () => {
        if (!onToggleHistory) {
            return;
        }

        closeMenu();
        await onToggleHistory();
    }, [closeMenu, onToggleHistory]);

    const handleToggleArchived = useCallback(() => {
        closeMenu();
        onToggleArchived?.();
    }, [closeMenu, onToggleArchived]);

    const handleSummarize = useCallback(() => {
        closeMenuForDialog();
        onSummarize?.();
    }, [closeMenuForDialog, onSummarize]);

    const handleShareImage = useCallback(() => {
        closeMenuForDialog();
        onShareImage?.();
    }, [closeMenuForDialog, onShareImage]);

    const handleSharePrivately = useCallback(() => {
        closeMenuForDialog();
        onSharePrivately?.();
    }, [closeMenuForDialog, onSharePrivately]);

    const handleShareWithSelected = useCallback(() => {
        closeMenuForDialog();
        onShareWithSelected?.();
    }, [closeMenuForDialog, onShareWithSelected]);

    const handlePrint = useCallback(() => {
        closeMenuForDialog();
        onPrint?.();
    }, [closeMenuForDialog, onPrint]);

    const handleLifeEvent = useCallback(() => {
        closeMenuForDialog();
        lifeEventAction?.onSelect();
    }, [closeMenuForDialog, lifeEventAction]);
    const handleRemindToReread = useCallback(() => {
        closeMenuForDialog();
        onRemindToReread?.();
    }, [closeMenuForDialog, onRemindToReread]);

    // The form takes focus, or a dialog asks first and gives focus back to the menu button
    const handleUseAsStartingPoint = useCallback(() => {
        closeMenuForDialog();
        onUseAsStartingPoint?.();
    }, [closeMenuForDialog, onUseAsStartingPoint]);

    const handleMoveToDiary = useCallback(() => {
        closeMenuForDialog();
        onMoveToDiary?.();
    }, [closeMenuForDialog, onMoveToDiary]);

    const handleAlsoIn = useCallback(() => {
        closeMenuForDialog();
        onAlsoIn?.();
    }, [closeMenuForDialog, onAlsoIn]);

    const handleDelete = useCallback(() => {
        closeMenuForDialog();
        onDelete?.();
    }, [closeMenuForDialog, onDelete]);

    return (
        <div className="relative" ref={menuRef}>
            <IconActionButton
                buttonRef={triggerRef}
                onClick={toggleMenu}
                className={`p-1.5 ${menuButtonClass}`}
                title={t('moreActions')}
                ariaLabel={t('moreActions')}
                ariaExpanded={menuOpen}
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5h.01M12 12h.01M12 19h.01" />
                </svg>
            </IconActionButton>
            {menuOpen && (
                <div
                    role="menu"
                    aria-label={t('moreActions')}
                    className={`absolute right-0 top-full z-20 mt-2 min-w-[220px] rounded-lg border py-1 shadow-xl ${isDark ? 'border-gray-700 bg-gray-800/95' : 'border-gray-200 bg-white/95'}`}
                >
                    {entryPermalink && (
                        <a
                            href={entryPermalink}
                            role="menuitem"
                            onClick={closeMenu}
                            className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors ${secondaryActionClass}`}
                            title={t('entryPermalink')}
                            aria-label={t('entryPermalink')}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14a3 3 0 004.243 0l3.536-3.536a3 3 0 00-4.243-4.243L11 8m3 8l-2.293 2.293a3 3 0 01-4.243-4.243L11 11" />
                            </svg>
                            <span>{t('entryPermalink')}</span>
                        </a>
                    )}
                    {onShareEntry && (
                        <MenuActionButton
                            onClick={() => void handleShare()}
                            className={shareReady ? 'text-green-400 hover:bg-green-500/10' : secondaryActionClass}
                            title={shareReady ? t('entryLinkCopied') : t('shareEntry')}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.882 13.119 9 12.825 9 12.5a2.5 2.5 0 10-2.5 2.5c.325 0 .619-.118.842-.316l8.632 4.316A2.49 2.49 0 0016 19.5a2.5 2.5 0 102.5-2.5c-.325 0-.619.118-.842.316l-8.632-4.316A2.49 2.49 0 009 12.5c0-.325-.118-.619-.316-.842l8.632-4.316A2.49 2.49 0 0018.5 7a2.5 2.5 0 10-2.5-2.5c0 .325.118.619.316.842l-8.632 4.316z" />
                            </svg>
                            <span>{shareReady ? t('entryLinkCopied') : t('shareEntry')}</span>
                        </MenuActionButton>
                    )}
                    {onShareImage && (
                        <MenuActionButton
                            onClick={handleShareImage}
                            className={secondaryActionClass}
                            title={t('shareAsImage')}
                        >
                            <svg className="h-4 w-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                                <rect x="3" y="4" width="18" height="16" rx="2" />
                                <circle cx="9" cy="10" r="1.75" />
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 16l-5-5-8 9" />
                            </svg>
                            <span>{t('shareAsImage')}</span>
                        </MenuActionButton>
                    )}
                    {onSharePrivately && (
                        <MenuActionButton
                            onClick={handleSharePrivately}
                            className={secondaryActionClass}
                            title={t('sharePrivately')}
                        >
                            <svg className="h-4 w-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                                <rect x="5" y="11" width="14" height="10" rx="2" />
                                <path strokeLinecap="round" d="M8 11V8a4 4 0 018 0v3" />
                            </svg>
                            <span>{t('sharePrivately')}</span>
                        </MenuActionButton>
                    )}
                    {onShareWithSelected && (
                        <MenuActionButton
                            onClick={handleShareWithSelected}
                            className={secondaryActionClass}
                            title={t('shareWithSelected')}
                        >
                            <VisibilityIcon visibility="selected" className="h-4 w-4 flex-shrink-0" />
                            <span>{t('shareWithSelected')}</span>
                        </MenuActionButton>
                    )}
                    {onPrint && (
                        <MenuActionButton
                            onClick={handlePrint}
                            className={secondaryActionClass}
                            title={t('printEntry')}
                        >
                            <PrintIcon className="h-4 w-4 flex-shrink-0" />
                            <span>{t('printEntry')}</span>
                        </MenuActionButton>
                    )}
                    {onRemindToReread && (
                        <MenuActionButton
                            onClick={handleRemindToReread}
                            className={secondaryActionClass}
                            title={t('rereadRemindAction')}
                        >
                            <RereadIcon />
                            <span>{t('rereadRemindAction')}</span>
                        </MenuActionButton>
                    )}
                    {lifeEventAction && (
                        <MenuActionButton
                            onClick={handleLifeEvent}
                            className={secondaryActionClass}
                            title={lifeEventAction.label}
                        >
                            <span className="codicon codicon-milestone h-4 w-4 flex-shrink-0" aria-hidden="true" />
                            <span>{lifeEventAction.label}</span>
                        </MenuActionButton>
                    )}
                    {onToggleHistory && (
                        <MenuActionButton
                            onClick={() => void handleToggleHistory()}
                            className={showHistory ? 'text-amber-400 hover:bg-amber-500/10' : secondaryActionClass}
                            title={t('viewHistory')}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>{t('viewHistory')}</span>
                        </MenuActionButton>
                    )}
                    {onSummarize && (
                        <MenuActionButton
                            onClick={handleSummarize}
                            className={secondaryActionClass}
                            title={t('summarizeEntry')}
                        >
                            <svg className="h-4 w-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M7 4h10l3 3v13H7z" />
                                <path strokeLinecap="round" d="M10 11h7M10 15h7" />
                            </svg>
                            <span>{t('summarizeEntry')}</span>
                        </MenuActionButton>
                    )}
                    {onUseAsStartingPoint && (
                        <MenuActionButton
                            onClick={handleUseAsStartingPoint}
                            className={secondaryActionClass}
                            title={t('useAsStartingPoint')}
                        >
                            <svg className="h-4 w-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                                <rect x="8" y="8" width="12" height="12" rx="2" />
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" />
                            </svg>
                            <span>{t('useAsStartingPoint')}</span>
                        </MenuActionButton>
                    )}
                    {onMoveToDiary && (
                        <MenuActionButton
                            onClick={handleMoveToDiary}
                            className={secondaryActionClass}
                            title={t('moveToDiaryAction')}
                        >
                            <svg className="h-4 w-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h4l2 2h6a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2z" />
                                <path strokeLinecap="round" strokeLinejoin="round" d="M10 13h6m-2-2l2 2-2 2" />
                            </svg>
                            <span>{t('moveToDiaryAction')}</span>
                        </MenuActionButton>
                    )}
                    {onAlsoIn && (
                        <MenuActionButton onClick={handleAlsoIn} className={secondaryActionClass} title={t('alsoInAction')}>
                            <span className="codicon codicon-library h-4 w-4 flex-shrink-0" aria-hidden="true" />
                            <span>{t('alsoInAction')}</span>
                        </MenuActionButton>
                    )}
                    {onToggleArchived && <MenuActionButton
                        onClick={handleToggleArchived}
                        className={isArchived ? 'text-sky-400 hover:bg-sky-500/10' : secondaryActionClass}
                        title={archiveActionLabel}
                    >
                        <svg className="h-4 w-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path d="M5 8h14" />
                            <path d="M5 8l1 11h12l1-11" />
                            <path d={isArchived ? 'M9 12h6' : 'M9 12h6m-3-3v6'} />
                        </svg>
                        <span>{archiveActionLabel}</span>
                    </MenuActionButton>}
                    {lockAction && (
                        <MenuActionButton
                            onClick={() => {
                                closeMenuForDialog();
                                lockAction.onSelect();
                            }}
                            disabled={lockAction.disabled}
                            className={`${secondaryActionClass} disabled:cursor-not-allowed disabled:opacity-60`}
                            title={lockAction.label}
                        >
                            <span className="codicon codicon-lock h-4 w-4 flex-shrink-0" aria-hidden="true" />
                            <span>{lockAction.label}</span>
                        </MenuActionButton>
                    )}
                    {onDelete && <MenuActionButton
                        onClick={handleDelete}
                        className={destructiveSecondaryActionClass}
                        title={t('delete')}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        <span>{t('delete')}</span>
                    </MenuActionButton>}
                </div>
            )}
        </div>
    );
}
