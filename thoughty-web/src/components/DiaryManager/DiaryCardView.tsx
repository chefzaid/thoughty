import type { Diary as ApiDiary } from '../../types';
import { DIARY_AI_MODE_SUMMARIES } from '../../utils/diaryAi';
import { describeDiaryGoal } from '../../utils/diaryGoals';
import { describeDiaryTemplate, type EntryTemplate } from '../../utils/entryTemplates';
import type { Language } from '../../utils/translations';
import DiaryLockButton from '../ContentLock/DiaryLockButton';
import DiaryMembersPanel from '../SharedDiaries/DiaryMembersPanel';

export type ManagedDiary = Pick<
    ApiDiary,
    'id' | 'name' | 'icon' | 'color' | 'visibility' | 'isDefault' | 'goalType' | 'goalTarget' | 'defaultTemplateId'
> & Partial<Pick<ApiDiary, 'isLocked' | 'aiMode' | 'coWriterCount'>>;

interface DiaryCardViewProps {
    readonly diary: ManagedDiary;
    readonly index: number;
    readonly entryTemplates: readonly EntryTemplate[];
    readonly reminderText: string | null;
    readonly sharedDiaries: boolean;
    readonly isSharingOpen: boolean;
    readonly theme: 'light' | 'dark';
    readonly language: Language;
    readonly onKeyboardReorder: (index: number, direction: -1 | 1) => Promise<void>;
    readonly onSetDefault: (diary: ManagedDiary) => Promise<void>;
    readonly onToggleSharing: () => void;
    readonly onEdit: (diary: ManagedDiary) => void;
    readonly onDelete: (diary: ManagedDiary) => void;
    readonly t: (key: string, params?: Record<string, string | number>) => string;
}

/** Read-only card body for one diary in Manage Diaries, with drag/keyboard reorder and row actions. */
export default function DiaryCardView({
    diary,
    index,
    entryTemplates,
    reminderText,
    sharedDiaries,
    isSharingOpen,
    theme,
    language,
    onKeyboardReorder,
    onSetDefault,
    onToggleSharing,
    onEdit,
    onDelete,
    t,
}: DiaryCardViewProps) {
    return (
        <>
            <div className="diary-info">
                <button
                    type="button"
                    className="drag-handle"
                    title={t('dragToReorder')}
                    aria-label={`${diary.name} ${t('dragToReorder')}`}
                    onKeyDown={(event) => {
                        if (event.key === 'ArrowUp') {
                            event.preventDefault();
                            void onKeyboardReorder(index, -1);
                        }

                        if (event.key === 'ArrowDown') {
                            event.preventDefault();
                            void onKeyboardReorder(index, 1);
                        }
                    }}
                >
                    ⠿
                </button>
                <span className="diary-icon">{diary.icon || '📓'}</span>
                <div className="diary-details">
                    <span className="diary-name-row">
                        <span className="diary-color-dot" />
                        <span className="diary-name">{diary.name}</span>
                        {diary.isLocked && <span className="codicon codicon-lock diary-lock-badge" title={t('lockedEntryHint')} aria-label={t('lockedEntryHint')} role="img" />}
                        {sharedDiaries && (diary.coWriterCount ?? 0) > 0 && <span className="codicon codicon-organization diary-shared-badge" title={t('sharedDiaryBadge')} aria-label={t('sharedDiaryBadge')} role="img" />}
                    </span>
                    <span className="diary-visibility">{t('defaultVisibility')}: {t(diary.visibility)}</span>
                    {diary.goalType && diary.goalTarget && (
                        <span className="diary-goal-summary">
                            {t('diaryGoalSummary', { goal: describeDiaryGoal(t, language, diary.goalType, diary.goalTarget) })}
                        </span>
                    )}
                    {diary.defaultTemplateId && (
                        <span className="diary-goal-summary">{describeDiaryTemplate(diary.defaultTemplateId, entryTemplates, t)}</span>
                    )}
                    {diary.aiMode && diary.aiMode !== 'on' && <span className="diary-goal-summary">{t(DIARY_AI_MODE_SUMMARIES[diary.aiMode])}</span>}
                    {reminderText && (
                        <span className="diary-goal-summary">{reminderText}</span>
                    )}
                </div>
                {diary.isDefault && (
                    <span className="default-badge">{t('defaultDiary')}</span>
                )}
            </div>
            <div className="diary-actions">
                {!diary.isDefault && (
                    <button
                        type="button"
                        onClick={() => void onSetDefault(diary)}
                        className="action-btn set-default"
                        title={t('setAsDefault')}
                    >
                        ☆
                    </button>
                )}
                {sharedDiaries && (
                    <button
                        type="button"
                        onClick={onToggleSharing}
                        className="action-btn share"
                        title={t('sharedDiaryShareHint')}
                        aria-label={`${diary.name}: ${t('sharedDiaryShare')}`}
                        aria-expanded={isSharingOpen}
                    >
                        <span className="codicon codicon-organization" aria-hidden="true" />
                    </button>
                )}
                <DiaryLockButton diary={diary} theme={theme} t={t} />
                <button
                    type="button"
                    onClick={() => onEdit(diary)}
                    className="action-btn edit"
                    title={t('edit')}
                >
                    ✏️
                </button>
                {!diary.isDefault && (
                    <button
                        type="button"
                        onClick={() => onDelete(diary)}
                        className="action-btn delete"
                        title={t('delete')}
                    >
                        🗑️
                    </button>
                )}
            </div>
            {sharedDiaries && isSharingOpen && (
                <DiaryMembersPanel diary={diary} theme={theme} t={t} />
            )}
        </>
    );
}
