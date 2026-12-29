import type { DiaryGoalDraft } from '../../utils/diaryGoals';
import type { EntryTemplate } from '../../utils/entryTemplates';
import DiaryAiField, { type DiaryAiMode } from './DiaryAiField';
import DiaryColorField from './DiaryColorField';
import DiaryGoalField from './DiaryGoalField';
import DiaryIconPicker from './DiaryIconPicker';
import DiaryTemplateField from './DiaryTemplateField';
import DiaryVisibilityField from './DiaryVisibilityField';

interface DiaryFieldsGroupProps {
    readonly icon: string;
    readonly iconPickerOpen: boolean;
    readonly onToggleIconPicker: () => void;
    readonly onPickIcon: (icon: string) => void;
    readonly name: string;
    readonly onNameChange: (name: string) => void;
    readonly namePlaceholder?: string;
    readonly color: string;
    readonly onColorChange: (color: string) => void;
    readonly visibility: 'public' | 'private';
    readonly onVisibilityChange: (visibility: 'public' | 'private') => void;
    readonly publicSharing: boolean;
    readonly publicFeed: boolean;
    readonly goal: DiaryGoalDraft;
    readonly onGoalChange: (goal: DiaryGoalDraft) => void;
    readonly templateId: string;
    readonly templates: readonly EntryTemplate[];
    readonly onTemplateChange: (templateId: string) => void;
    readonly aiMode: DiaryAiMode;
    readonly onAiModeChange: (aiMode: DiaryAiMode) => void;
    readonly t: (key: string, params?: Record<string, string | number>) => string;
}

/**
 * Shared fields for creating and editing a diary: icon, name, accent color, default visibility,
 * writing goal, default template, and AI mode.
 */
export default function DiaryFieldsGroup({
    icon,
    iconPickerOpen,
    onToggleIconPicker,
    onPickIcon,
    name,
    onNameChange,
    namePlaceholder,
    color,
    onColorChange,
    visibility,
    onVisibilityChange,
    publicSharing,
    publicFeed,
    goal,
    onGoalChange,
    templateId,
    templates,
    onTemplateChange,
    aiMode,
    onAiModeChange,
    t,
}: DiaryFieldsGroupProps) {
    return (
        <>
            <DiaryIconPicker
                icon={icon}
                open={iconPickerOpen}
                onToggle={onToggleIconPicker}
                onPick={onPickIcon}
            />
            <input
                type="text"
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder={namePlaceholder}
                aria-label={t('diaryName')}
                className="diary-name-input"
            />
            <DiaryColorField
                color={color}
                onChange={onColorChange}
                label={t('diaryColor')}
            />
            <DiaryVisibilityField
                visibility={visibility}
                onChange={onVisibilityChange}
                publicSharing={publicSharing}
                publicFeed={publicFeed}
                t={t}
            />
            <DiaryGoalField goal={goal} onChange={onGoalChange} t={t} />
            <DiaryTemplateField templateId={templateId} templates={templates} onChange={onTemplateChange} t={t} />
            <DiaryAiField aiMode={aiMode} onChange={onAiModeChange} t={t} />
        </>
    );
}
