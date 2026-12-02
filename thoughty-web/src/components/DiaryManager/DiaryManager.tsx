import { useState, useRef, type ComponentPropsWithoutRef, type CSSProperties } from 'react';
import './DiaryManager.css';
import DiaryDeleteDialog from './DiaryDeleteDialog';
import PageHeader from '../PageHeader/PageHeader';
import DiaryGoalField from './DiaryGoalField';
import DiaryIconPicker from './DiaryIconPicker';
import DiaryColorField from './DiaryColorField';
import DiaryTemplateField from './DiaryTemplateField';
import DiaryReminderField from './DiaryReminderField';
import DiaryAiField, { type DiaryAiMode } from './DiaryAiField';
import DiaryVisibilityField from './DiaryVisibilityField';
import DiaryMembersPanel from '../SharedDiaries/DiaryMembersPanel';
import SharedDiariesSection from '../SharedDiaries/SharedDiariesSection';
import { describeDiaryTemplate, type EntryTemplate } from '../../utils/entryTemplates';
import type { Diary as ApiDiary, DiaryFormData } from '../../types';
import type { DiaryDeletionChoices } from '../../services/api';
import { DEFAULT_DIARY_COLORS, normalizeDiaryColor, resolveDiaryColor, withAlpha } from '../../utils/diaryColors';
import { describeDiaryGoal, diaryGoalDraft, NO_DIARY_GOAL, readDiaryGoal } from '../../utils/diaryGoals';
import { resolveLanguage } from '../../utils/language';
import { formatDeliveryHour } from '../../utils/timeZone';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import { useFeedParticipation } from '../FeedParticipation/feedParticipation';
import DiaryLockButton from '../ContentLock/DiaryLockButton';
import { DIARY_AI_MODE_SUMMARIES } from '../../utils/diaryAi';

/** The diary fields Manage Diaries reads. */
type Diary = Pick<ApiDiary, 'id' | 'name' | 'icon' | 'color' | 'visibility' | 'isDefault' | 'goalType' | 'goalTarget' | 'defaultTemplateId'>
    & Partial<Pick<ApiDiary, 'isLocked' | 'aiMode' | 'coWriterCount'>>;

/** The diaries' own writing reminder hours (by diary ID), and whether an email can reach the writer. */
export interface DiaryReminderHours {
    readonly hours: Readonly<Record<number, number>>;
    readonly emailAvailable: boolean;
}

const DEFAULT_NEW_DIARY_COLOR = DEFAULT_DIARY_COLORS[0] ?? '#E76F51';

interface DiaryManagerProps {
    readonly diaries: Diary[];
    readonly onCreateDiary: (data: DiaryFormData) => Promise<void>;
    readonly onUpdateDiary: (id: number, data: DiaryFormData) => Promise<void>;
    readonly onDeleteDiary: (id: number, choices?: DiaryDeletionChoices) => Promise<void>;
    readonly onSetDefault: (id: number) => Promise<void>;
    readonly onReorderDiaries: (orderedIds: number[]) => Promise<void>;
    readonly onBack: () => void;
    /** The templates a diary can start its entries from: the built-in ones, then the writer's own. */
    readonly entryTemplates?: readonly EntryTemplate[];
    /** The diaries' own reminder hours; without them and `onSaveWritingReminder`, the field is left out. */
    readonly writingReminders?: DiaryReminderHours;
    /** Gives a diary its own writing reminder hour, or removes it with null; rejects with a translation key. */
    readonly onSaveWritingReminder?: (diaryId: number, hour: number | null) => Promise<void>;
    readonly theme?: 'light' | 'dark';
    readonly language?: string;
    /** Shared diaries are on: each diary can be shared, and the invites and the diaries shared with the writer show. */
    readonly sharing?: boolean;
    readonly t: (key: string, params?: Record<string, string | number>) => string;
}

function DiaryManager({ diaries, onCreateDiary, onUpdateDiary, onDeleteDiary, onSetDefault, onReorderDiaries, onBack, entryTemplates = [], writingReminders, onSaveWritingReminder, theme, language, sharing: sharedDiaries = false, t }: DiaryManagerProps) {
    const [newDiaryName, setNewDiaryName] = useState<string>('');
    const [newDiaryIcon, setNewDiaryIcon] = useState<string>('📓');
    const [newDiaryColor, setNewDiaryColor] = useState<string>(DEFAULT_NEW_DIARY_COLOR);
    const [newDiaryVisibility, setNewDiaryVisibility] = useState<'public' | 'private'>('private');
    // While public sharing is switched off a diary's default can be made private, not public
    const publicSharing = useFeatureFlag('publicSharing');
    const publicFeed = useFeedParticipation().enabled;
    const [sharingDiaryId, setSharingDiaryId] = useState<number | null>(null);
    const [newDiaryGoal, setNewDiaryGoal] = useState(NO_DIARY_GOAL);
    const [newDiaryTemplate, setNewDiaryTemplate] = useState('');
    const [newDiaryAiMode, setNewDiaryAiMode] = useState<DiaryAiMode>('on');
    const [editingDiary, setEditingDiary] = useState<Diary | null>(null);
    const [editName, setEditName] = useState<string>('');
    const [editIcon, setEditIcon] = useState<string>('');
    const [editColor, setEditColor] = useState<string>(DEFAULT_NEW_DIARY_COLOR);
    const [editVisibility, setEditVisibility] = useState<'public' | 'private'>('private');
    const [editGoal, setEditGoal] = useState(NO_DIARY_GOAL);
    const [editTemplate, setEditTemplate] = useState('');
    const [editAiMode, setEditAiMode] = useState<DiaryAiMode>('on');
    const [editReminder, setEditReminder] = useState('');
    const [savingEdit, setSavingEdit] = useState(false);
    /** A translation key, or a message the API sent, which `t` passes through. */
    const [error, setError] = useState<string>('');
    const [showIconPicker, setShowIconPicker] = useState<'new' | number | null>(null);
    const [diaryPendingDelete, setDiaryPendingDelete] = useState<Diary | null>(null);
    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);

    const isLight = theme === 'light';
    const uiLanguage = resolveLanguage(language);
    const canSetReminder = Boolean(writingReminders && onSaveWritingReminder);
    const reminderHour = (diaryId: number): number | undefined => writingReminders?.hours[diaryId];
    const reminderSummary = (diaryId: number): string | null => {
        const hour = reminderHour(diaryId);
        return hour === undefined ? null : t('diaryReminderSummary', { time: formatDeliveryHour(hour, uiLanguage) });
    };

    const getDiaryAccentStyle = (diary: Pick<Diary, 'id' | 'name' | 'color'>): CSSProperties => {
        const diaryColor = resolveDiaryColor(diary);
        return {
            '--diary-accent': diaryColor,
            '--diary-accent-soft': withAlpha(diaryColor, isLight ? 0.14 : 0.18),
        } as CSSProperties;
    };

    const handleCreate = async (e: Parameters<NonNullable<ComponentPropsWithoutRef<'form'>['onSubmit']>>[0]) => {
        e.preventDefault();
        setError('');

        if (!newDiaryName.trim()) {
            setError('diaryNameRequired');
            return;
        }
        const goal = readDiaryGoal(newDiaryGoal, t, uiLanguage);
        if ('error' in goal) {
            setError(goal.error);
            return;
        }

        try {
            await onCreateDiary({
                name: newDiaryName.trim(),
                icon: newDiaryIcon,
                color: normalizeDiaryColor(newDiaryColor) ?? DEFAULT_NEW_DIARY_COLOR,
                visibility: newDiaryVisibility,
                ...goal.fields,
                defaultTemplateId: newDiaryTemplate || null,
                aiMode: newDiaryAiMode,
            });
            setNewDiaryName('');
            setNewDiaryIcon('📓');
            setNewDiaryColor(DEFAULT_NEW_DIARY_COLOR);
            setNewDiaryVisibility('private');
            setNewDiaryGoal(NO_DIARY_GOAL);
            setNewDiaryTemplate('');
            setNewDiaryAiMode('on');
        } catch (err) {
            setError((err as Error).message || 'diaryCreateFailed');
        }
    };

    const handleEdit = (diary: Diary): void => {
        setEditingDiary(diary);
        setEditName(diary.name);
        setEditIcon(diary.icon);
        setEditColor(resolveDiaryColor(diary));
        setEditVisibility(diary.visibility);
        setEditGoal(diaryGoalDraft(diary.goalType, diary.goalTarget));
        setEditTemplate(diary.defaultTemplateId ?? '');
        setEditAiMode(diary.aiMode ?? 'on');
        setEditReminder(String(reminderHour(diary.id) ?? ''));
    };

    const handleSaveEdit = async (): Promise<void> => {
        if (!editName.trim() || !editingDiary || savingEdit) return;
        const goal = readDiaryGoal(editGoal, t, uiLanguage);
        if ('error' in goal) {
            setError(goal.error);
            return;
        }

        setError('');
        setSavingEdit(true);
        try {
            await onUpdateDiary(editingDiary.id, {
                name: editName.trim(),
                icon: editIcon,
                color: normalizeDiaryColor(editColor) ?? resolveDiaryColor(editingDiary),
                visibility: editVisibility,
                ...goal.fields,
                defaultTemplateId: editTemplate || null,
                aiMode: editAiMode,
            });
            if (onSaveWritingReminder && editReminder !== String(reminderHour(editingDiary.id) ?? '')) {
                await onSaveWritingReminder(editingDiary.id, editReminder === '' ? null : Number(editReminder));
            }
            setEditingDiary(null);
        } catch (err) {
            setError((err as Error).message || 'diaryUpdateFailed');
        } finally {
            setSavingEdit(false);
        }
    };

    const handleDelete = (diary: Diary): void => {
        if (diary.isDefault) {
            setError('diaryDefaultDeleteBlocked');
            return;
        }
        setDiaryPendingDelete(diary);
    };

    const confirmDelete = async (choices: DiaryDeletionChoices): Promise<void> => {
        if (!diaryPendingDelete) return;
        const { id } = diaryPendingDelete;
        setDiaryPendingDelete(null);
        try {
            await onDeleteDiary(id, choices);
        } catch (err) {
            setError((err as Error).message || 'diaryDeleteFailed');
        }
    };

    const handleSetDefault = async (diary: Diary): Promise<void> => {
        try {
            await onSetDefault(diary.id);
        } catch (err) {
            setError((err as Error).message || 'diarySetDefaultFailed');
        }
    };

    const handleDragStart = (index: number): void => {
        dragItem.current = index;
    };

    const handleDragOver = (e: React.DragEvent, index: number): void => {
        e.preventDefault();
        dragOverItem.current = index;
    };

    const handleDrop = async (): Promise<void> => {
        if (dragItem.current === null || dragOverItem.current === null || dragItem.current === dragOverItem.current) {
            dragItem.current = null;
            dragOverItem.current = null;
            return;
        }
        const reordered = [...diaries];
        const [removed] = reordered.splice(dragItem.current, 1);
        if (!removed) {
            return;
        }
        reordered.splice(dragOverItem.current, 0, removed);
        dragItem.current = null;
        dragOverItem.current = null;
        try {
            await onReorderDiaries(reordered.map(d => d.id));
        } catch (err) {
            setError((err as Error).message || 'diaryReorderFailed');
        }
    };

    const handleKeyboardReorder = async (index: number, direction: -1 | 1): Promise<void> => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= diaries.length) {
            return;
        }

        const reordered = [...diaries];
        const [movedDiary] = reordered.splice(index, 1);
        if (!movedDiary) {
            return;
        }
        reordered.splice(targetIndex, 0, movedDiary);

        try {
            await onReorderDiaries(reordered.map((diary) => diary.id));
        } catch (err) {
            setError((err as Error).message || 'diaryReorderFailed');
        }
    };

    return (
        <div className={`diary-manager ${isLight ? 'light' : 'dark'}`}>
            <PageHeader title={t('manageDiaries')} back={{ label: t('journal'), onClick: onBack }} theme={isLight ? 'light' : 'dark'} />

            {error && (
                <div className="error-message">
                    {t(error)}
                    <button type="button" onClick={() => setError('')}>×</button>
                </div>
            )}

            {/* Create New Diary Form */}
            <div className="create-diary-section">
                <h2>{t('newDiary')}</h2>
                <form onSubmit={handleCreate} className="create-diary-form" noValidate>
                    <div className="form-row">
                        <DiaryIconPicker
                            icon={newDiaryIcon}
                            open={showIconPicker === 'new'}
                            onToggle={() => setShowIconPicker(showIconPicker === 'new' ? null : 'new')}
                            onPick={(icon) => {
                                setNewDiaryIcon(icon);
                                setShowIconPicker(null);
                            }}
                        />
                        <input
                            type="text"
                            value={newDiaryName}
                            onChange={(e) => setNewDiaryName(e.target.value)}
                            placeholder={t('diaryName')}
                            aria-label={t('diaryName')}
                            className="diary-name-input"
                        />
                        <DiaryColorField
                            color={newDiaryColor}
                            onChange={setNewDiaryColor}
                            label={t('diaryColor')}
                        />
                        <DiaryVisibilityField visibility={newDiaryVisibility} onChange={setNewDiaryVisibility} publicSharing={publicSharing} publicFeed={publicFeed} t={t} />
                        <DiaryGoalField goal={newDiaryGoal} onChange={setNewDiaryGoal} t={t} />
                        <DiaryTemplateField templateId={newDiaryTemplate} templates={entryTemplates} onChange={setNewDiaryTemplate} t={t} />
                        <DiaryAiField aiMode={newDiaryAiMode} onChange={setNewDiaryAiMode} t={t} />
                        <button type="submit" className="create-btn">
                            {t('createDiary')}
                        </button>
                    </div>
                </form>
            </div>

            {/* Diaries List */}
            <div className="diaries-list">
                <h2>{t('diaries')}</h2>
                {diaries.length === 0 ? (
                    <p className="no-diaries">{t('noDiaries')}</p>
                ) : (
                    <ul className="diary-cards">
                        {diaries.map((diary, index) => (
                            <li
                                key={diary.id}
                                className={`diary-card ${diary.isDefault ? 'default' : ''} ${editingDiary?.id === diary.id ? 'editing' : ''} ${sharingDiaryId === diary.id ? 'sharing' : ''}`}
                                draggable={editingDiary?.id !== diary.id}
                                onDragStart={() => handleDragStart(index)}
                                onDragOver={(e) => handleDragOver(e, index)}
                                onDrop={handleDrop}
                                style={getDiaryAccentStyle(diary)}
                            >
                                {editingDiary?.id === diary.id ? (
                                    <div className="edit-form">
                                        <div className="edit-row">
                                            <DiaryIconPicker
                                                icon={editIcon}
                                                open={showIconPicker === diary.id}
                                                onToggle={() => setShowIconPicker(showIconPicker === diary.id ? null : diary.id)}
                                                onPick={(icon) => {
                                                    setEditIcon(icon);
                                                    setShowIconPicker(null);
                                                }}
                                            />
                                            <input
                                                type="text"
                                                value={editName}
                                                onChange={(e) => setEditName(e.target.value)}
                                                aria-label={t('diaryName')}
                                                className="diary-name-input"
                                            />
                                            <DiaryColorField
                                                color={editColor}
                                                onChange={setEditColor}
                                                label={t('diaryColor')}
                                            />
                                            <DiaryVisibilityField visibility={editVisibility} onChange={setEditVisibility} publicSharing={publicSharing} publicFeed={publicFeed} t={t} />
                                            <DiaryGoalField goal={editGoal} onChange={setEditGoal} t={t} />
                                            <DiaryTemplateField templateId={editTemplate} templates={entryTemplates} onChange={setEditTemplate} t={t} />
                                            <DiaryAiField aiMode={editAiMode} onChange={setEditAiMode} t={t} />
                                            {canSetReminder && (
                                                <DiaryReminderField hour={editReminder} emailAvailable={writingReminders?.emailAvailable ?? false} onChange={setEditReminder} language={uiLanguage} t={t} />
                                            )}
                                        </div>
                                        <div className="edit-actions">
                                            <button type="button" onClick={handleSaveEdit} className="save-btn" disabled={savingEdit}>{savingEdit ? t('diarySaving') : t('save')}</button>
                                            <button type="button" onClick={() => setEditingDiary(null)} className="cancel-btn">{t('cancel')}</button>
                                        </div>
                                    </div>
                                ) : (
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
                                                        void handleKeyboardReorder(index, -1);
                                                    }

                                                    if (event.key === 'ArrowDown') {
                                                        event.preventDefault();
                                                        void handleKeyboardReorder(index, 1);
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
                                                        {t('diaryGoalSummary', { goal: describeDiaryGoal(t, uiLanguage, diary.goalType, diary.goalTarget) })}
                                                    </span>
                                                )}
                                                {diary.defaultTemplateId && (
                                                    <span className="diary-goal-summary">{describeDiaryTemplate(diary.defaultTemplateId, entryTemplates, t)}</span>
                                                )}
                                                {diary.aiMode && diary.aiMode !== 'on' && <span className="diary-goal-summary">{t(DIARY_AI_MODE_SUMMARIES[diary.aiMode])}</span>}
                                                {reminderSummary(diary.id) && (
                                                    <span className="diary-goal-summary">{reminderSummary(diary.id)}</span>
                                                )}
                                            </div>
                                            {diary.isDefault && (
                                                <span className="default-badge">{t('defaultDiary')}</span>
                                            )}
                                        </div>
                                        <div className="diary-actions">
                                            {!diary.isDefault && (
                                                <button type="button"
                                                    onClick={() => handleSetDefault(diary)}
                                                    className="action-btn set-default"
                                                    title={t('setAsDefault')}
                                                >
                                                    ☆
                                                </button>
                                            )}
                                            {sharedDiaries && (
                                                <button type="button"
                                                    onClick={() => setSharingDiaryId(sharingDiaryId === diary.id ? null : diary.id)}
                                                    className="action-btn share"
                                                    title={t('sharedDiaryShareHint')}
                                                    aria-label={`${diary.name}: ${t('sharedDiaryShare')}`}
                                                    aria-expanded={sharingDiaryId === diary.id}
                                                >
                                                    <span className="codicon codicon-organization" aria-hidden="true" />
                                                </button>
                                            )}
                                            <DiaryLockButton diary={diary} theme={isLight ? 'light' : 'dark'} t={t} />
                                            <button type="button"
                                                onClick={() => handleEdit(diary)}
                                                className="action-btn edit"
                                                title={t('edit')}
                                            >
                                                ✏️
                                            </button>
                                            {!diary.isDefault && (
                                                <button type="button"
                                                    onClick={() => handleDelete(diary)}
                                                    className="action-btn delete"
                                                    title={t('delete')}
                                                >
                                                    🗑️
                                                </button>
                                            )}
                                        </div>
                                        {sharedDiaries && sharingDiaryId === diary.id && (
                                            <DiaryMembersPanel diary={diary} theme={isLight ? 'light' : 'dark'} t={t} />
                                        )}
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            {sharedDiaries && <SharedDiariesSection theme={isLight ? 'light' : 'dark'} t={t} />}
            {diaryPendingDelete && (
                <DiaryDeleteDialog
                    diary={diaryPendingDelete}
                    theme={isLight ? 'light' : 'dark'}
                    language={uiLanguage}
                    onClose={() => setDiaryPendingDelete(null)}
                    onConfirm={(choices) => void confirmDelete(choices)}
                    t={t}
                />
            )}
        </div>
    );
}

export default DiaryManager;
