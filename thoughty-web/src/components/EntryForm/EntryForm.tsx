import { type ComponentPropsWithoutRef, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import TagPicker from '../TagPicker/TagPicker';
import AttachmentUpload from '../AttachmentUpload/AttachmentUpload';
import TypedDatePicker from '../TypedDatePicker/TypedDatePicker';
import EntryVisibilityControls from './EntryVisibilityControls';
import type { Attachment, Entry } from '../../types';
import type { EntryAudienceInput } from '../../services/api/audiencesService';
import type { TagMetadataMap } from '../../utils/tagMetadata';
import { getVisibilityButtonClass, nextToggledVisibility, visibilityButtonTitle } from '../../utils/entryVisibility';
import { entryTextStyle, type LetterSpacingPreference, type LineSpacingPreference } from '../../types/config';
import { templateLifeEvent, type EntryTemplate, type EntryTemplateDraft } from '../../utils/entryTemplates';
import AiSparkleIcon from '../AiSparkleIcon/AiSparkleIcon';
import GetInspiredMenu, { type GetInspiredMenuProps } from './GetInspiredMenu';
import PromptCardsMenu from '../PromptCards/PromptCardsMenu';
import { appendPrompt } from './appendPrompt';
import { useAutoGrowTextarea } from '../../hooks/useAutoGrowTextarea';
import { aiActionButtonClass } from './aiActionButton';
import { tintedTextClass } from '../../utils/tintedText';
import EntryTimeField from './EntryTimeField';
import EntryMoodField from './EntryMoodField';
import EntryLocationField from '../EntryLocation/EntryLocationField';
import type { EntryLocationDraft } from '../../utils/entryLocation';
import { MAX_ENTRY_TITLE_LENGTH } from '../../utils/entryTime';
import LazyMarkdownField from '../MarkdownEditor/LazyMarkdownField';
import FocusModeLauncher from '../FocusMode/FocusModeLauncher';
import EntryTemplateBar from './EntryTemplateBar';
import type { FontFamilyPreference } from '../../types';
import MentionSuggestions from '../People/MentionSuggestions';
import { useMentionAutocomplete } from '../People/useMentionAutocomplete';
import { resolveLanguage } from '../../utils/language';
import TimeCapsuleField from './TimeCapsuleField';
import LifeEventComposerField, { type LifeEventDraft } from '../Life/LifeEventComposerField';
import { defaultTimeCapsule, type TimeCapsuleDraft } from '../../utils/timeCapsule';
import { useInlineImageInsert } from '../InlineImages/useInlineImageInsert';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import { usePublicEntries } from '../FeedParticipation/feedParticipation';
import { useDictationField } from '../Dictation/useDictationField';
import type { ComposerDraftSync } from '../ComposerDraft/useComposerDraftSync';
import { ComposerDraftOfferBar, ComposerDraftStatusText } from '../ComposerDraft/ComposerDraftBar';

interface EntryFormProps {
    readonly newEntryText: string;
    readonly setNewEntryText: Dispatch<SetStateAction<string>>;
    /** Optional title; empty when the entry has none. */
    readonly title?: string;
    readonly setTitle?: Dispatch<SetStateAction<string>>;
    /** Optional time of day (`HH:MM`); empty when the entry has none. */
    readonly timeOfDay?: string;
    readonly setTimeOfDay?: Dispatch<SetStateAction<string>>;
    /** Optional mood from 1 to 5, and feeling words; null and empty when not recorded. */
    readonly mood?: number | null;
    readonly setMood?: Dispatch<SetStateAction<number | null>>;
    readonly feelings?: string[];
    readonly setFeelings?: Dispatch<SetStateAction<string[]>>;
    /** The place it is written; its field shows only when given (the writer turned Places on entries on). */
    readonly location?: EntryLocationDraft;
    readonly setLocation?: Dispatch<SetStateAction<EntryLocationDraft>>;
    /** The time capsule the entry is sealed as, or null; sealing keeps it private. */
    readonly timeCapsule?: TimeCapsuleDraft | null;
    readonly setTimeCapsule?: (value: TimeCapsuleDraft | null) => void;
    readonly lifeEvent?: LifeEventDraft | null;
    readonly setLifeEvent?: (value: LifeEventDraft | null) => void;
    readonly selectedDate: Date;
    readonly setSelectedDate: Dispatch<SetStateAction<Date>>;
    readonly tags: string[];
    readonly setTags: Dispatch<SetStateAction<string[]>>;
    readonly visibility: Entry['visibility'] | null;
    readonly setVisibility: Dispatch<SetStateAction<Entry['visibility'] | null>>;
    /** Who an entry shared with selected people is for; without `setAudience`, only private and public are offered. */
    readonly audience?: EntryAudienceInput | null;
    readonly setAudience?: (audience: EntryAudienceInput | null) => void;
    readonly format: 'plain' | 'markdown';
    readonly setFormat: Dispatch<SetStateAction<'plain' | 'markdown'>>;
    readonly allTags: string[];
    readonly tagMetadata?: TagMetadataMap;
    readonly formError: string;
    readonly suggestingTags?: boolean;
    readonly onSuggestTags?: () => Promise<boolean> | boolean;
    readonly fixingWriting?: boolean;
    readonly onFixWriting?: () => Promise<boolean> | boolean;
    readonly onGetInspiration?: GetInspiredMenuProps['onGenerate'];
    /** The prompt cards drawn so far (the `promptCardsDrawn` setting), and saving them; Draw a card needs no AI. */
    readonly promptCardsDrawn?: string;
    readonly onPromptCardsDrawnChange?: (drawn: string) => void;
    /** False until the settings holding the cards drawn have loaded: Draw a card waits for them. */
    readonly promptCardsReady?: boolean;
    readonly onSubmit: NonNullable<ComponentPropsWithoutRef<'form'>['onSubmit']>;
    readonly theme?: 'light' | 'dark';
    readonly t: (key: string, params?: Record<string, string | number>) => string;
    readonly pendingFiles?: File[];
    readonly uploadedAttachments?: Attachment[];
    readonly onAddFile?: (file: File) => void;
    readonly onRemovePendingFile?: (index: number) => void;
    readonly onRemoveUploadedAttachment?: (id: number) => void;
    readonly fontColor?: string;
    /** The writer's spacing of entry text, here and in focus mode. */
    readonly lineSpacing?: LineSpacingPreference;
    readonly letterSpacing?: LetterSpacingPreference;
    /** The writer's font settings and language, used by focus mode. */
    readonly fontFamily?: FontFamilyPreference;
    readonly fontSize?: string | number;
    readonly language?: string;
    readonly entryTemplates?: EntryTemplate[];
    /** Resolves whether the template was saved; the name dialog stays open with a message when it was not. */
    readonly onSaveTemplate?: (template: EntryTemplateDraft) => Promise<boolean>;
    /** Resolves whether the template was deleted; it stays selected when it was not. */
    readonly onDeleteTemplate?: (templateId: string) => Promise<boolean>;
    /** The draft saved as the writer types, which continues on their other devices. */
    readonly draft?: ComposerDraftSync;
    /** The name of the diary's default template while the composer holds it untouched. */
    readonly diaryTemplateName?: string | null;
    /** Shown above the date: the events of the composer's day on the writer's imported calendar. */
    readonly dayEvents?: ReactNode;
    /** The **Also in…** picker for the other diaries the new entry is shown in (ADR 0027). */
    readonly alsoIn?: ReactNode;
}

function entryFormClasses({ theme, format, visibility }: Pick<EntryFormProps, 'theme' | 'format' | 'visibility'>) {
    const inputClass = `w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none ${theme === 'light'
        ? 'bg-gray-50 border-gray-300 text-gray-900'
        : 'bg-gray-900 border-gray-700 text-gray-100'
        }`;

    const containerClass = `relative z-40 rounded-xl p-6 shadow-lg border mb-8 backdrop-blur-sm bg-opacity-50 overflow-visible ${theme === 'light'
        ? 'bg-white border-gray-200'
        : 'bg-gray-800 border-gray-700'
        }`;

    const markdownToggleClass = format === 'markdown'
        ? `border-indigo-500 bg-indigo-500/10 ${tintedTextClass('indigo', theme)}`
        : getVisibilityButtonClass(visibility ?? 'private', theme);

    return { inputClass, containerClass, markdownToggleClass };
}

function EntryForm({
    newEntryText,
    setNewEntryText,
    title = '',
    setTitle,
    timeOfDay = '',
    setTimeOfDay,
    mood = null,
    setMood,
    feelings = [],
    setFeelings,
    location,
    setLocation,
    timeCapsule = null,
    setTimeCapsule,
    lifeEvent = null, setLifeEvent,
    selectedDate,
    setSelectedDate,
    tags,
    setTags,
    visibility,
    setVisibility,
    audience = null,
    setAudience,
    format,
    setFormat,
    allTags,
    tagMetadata,
    formError,
    suggestingTags = false,
    onSuggestTags,
    fixingWriting = false,
    onFixWriting,
    onGetInspiration,
    promptCardsDrawn,
    onPromptCardsDrawnChange,
    promptCardsReady = true,
    onSubmit,
    theme,
    t,
    pendingFiles,
    uploadedAttachments,
    onAddFile,
    onRemovePendingFile,
    onRemoveUploadedAttachment,
    fontColor,
    lineSpacing,
    letterSpacing,
    fontFamily,
    fontSize,
    language,
    entryTemplates = [],
    onSaveTemplate,
    onDeleteTemplate,
    draft,
    diaryTemplateName = null,
    dayEvents,
    alsoIn,
}: EntryFormProps) {
    const writingArea = useAutoGrowTextarea(newEntryText);
    const inlineImages = useInlineImageInsert({
        text: newEntryText, setText: setNewEntryText, pendingFiles: pendingFiles ?? [], attachments: uploadedAttachments ?? [], theme, t,
    });
    const mentions = useMentionAutocomplete(newEntryText, setNewEntryText);
    const dictation = useDictationField({ fieldRef: inlineImages.fieldRef, text: newEntryText, setText: setNewEntryText, language, theme, t });
    const mentionSuggestions = (
        <MentionSuggestions suggestions={mentions.suggestions} theme={theme} language={resolveLanguage(language)} t={t} />
    );
    const writingTextStyle = entryTextStyle({ fontColor, lineSpacing, letterSpacing }, theme);
    const titleTextStyle = entryTextStyle({ fontColor, lineSpacing, letterSpacing }, theme, { title: true });

    const { inputClass, containerClass, markdownToggleClass } = entryFormClasses({ theme, format, visibility });
    const publicSharing = useFeatureFlag('publicSharing');
    const publicFeed = usePublicEntries() || !publicSharing;
    const aiOn = useFeatureFlag('ai');
    const visibilityTitle = visibilityButtonTitle({ timeCapsule, publicSharing, publicFeed, visibility }, t);

    const applyTemplate = (template: EntryTemplate): void => {
        setNewEntryText(template.content);
        setTags(template.tags);
        setVisibility(template.visibility);
        setFormat(template.format);
        if (template.sealYears) setTimeCapsule?.(defaultTimeCapsule(new Date(), template.sealYears));
        setLifeEvent?.(templateLifeEvent(template));
    };

    const changeTimeCapsule = (value: TimeCapsuleDraft | null): void => {
        setTimeCapsule?.(value);
        if (value) setVisibility('private');
    };

    const saveDraftAsTemplate = onSaveTemplate && ((name: string) => onSaveTemplate({
        name,
        content: newEntryText,
        tags,
        visibility: visibility === 'public' ? 'public' : 'private',
        format,
    }));

    return (
        <div className={containerClass} data-focus-mode-scope="">
            <form
                onSubmit={onSubmit}
                // Leaving the composer saves the draft at once
                onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && draft?.flush()}
                className="space-y-4 overflow-visible"
            >
                {draft && (
                    <ComposerDraftOfferBar draft={draft} composerEmpty={!newEntryText.trim() && !title.trim()} language={resolveLanguage(language)} theme={theme} t={t} />
                )}
                <EntryTemplateBar
                    templates={entryTemplates}
                    onApply={applyTemplate}
                    onSave={saveDraftAsTemplate}
                    onDelete={onDeleteTemplate}
                    canSave={newEntryText.trim() !== ''}
                    theme={theme}
                    t={t}
                />
                {diaryTemplateName && (
                    <p className={`text-xs ${theme === 'light' ? 'text-gray-600' : 'text-gray-400'}`}>
                        {t('diaryTemplateStarted', { name: diaryTemplateName })}
                    </p>
                )}
                {setTitle && (
                    <div>
                        <label htmlFor="composer-title" className="sr-only">{t('entryTitleLabel')}</label>
                        <input
                            id="composer-title"
                            type="text"
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            maxLength={MAX_ENTRY_TITLE_LENGTH}
                            placeholder={t('entryTitlePlaceholder')}
                            className={`${inputClass} font-semibold`}
                            style={titleTextStyle}
                        />
                    </div>
                )}
                <div ref={inlineImages.fieldRef} {...mentions.wrapperProps}>
                    {format === 'markdown' ? (
                        <LazyMarkdownField
                            fallback={(
                                <textarea
                                    ref={writingArea.ref}
                                    onPointerUp={writingArea.onPointerUp}
                                    className={`privacy-text w-full border p-4 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-colors resize-y ${theme === 'light'
                                        ? 'bg-gray-50 border-gray-300 text-gray-900'
                                        : 'bg-gray-900 border-gray-700 text-gray-100'
                                        }`}
                                    style={writingTextStyle}
                                    rows={3}
                                    placeholder={t('whatsOnYourMind')}
                                    title={t('entryReferenceHint')}
                                    value={newEntryText}
                                    onChange={(e) => setNewEntryText(e.target.value)}
                                    {...mentions.fieldProps}
                                />
                            )}
                            suggestions={mentionSuggestions}
                            theme={theme}
                            value={newEntryText}
                            onChange={(val) => setNewEntryText(val ?? '')}
                            preview="edit"
                            height={200}
                            textareaProps={{
                                placeholder: t('whatsOnYourMind'),
                                title: t('entryReferenceHint'),
                                style: { color: writingTextStyle.color },
                                ...mentions.fieldProps,
                            }}
                            spacing={{ lineSpacing, letterSpacing }}
                            onInsertImage={inlineImages.open}
                            t={t}
                        />
                    ) : (
                        <div className="relative">
                            <textarea
                                ref={writingArea.ref}
                                onPointerUp={writingArea.onPointerUp}
                                className={`privacy-text w-full border p-4 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-colors resize-y ${theme === 'light'
                                    ? 'bg-gray-50 border-gray-300 text-gray-900'
                                    : 'bg-gray-900 border-gray-700 text-gray-100'
                                    }`}
                                style={writingTextStyle}
                                rows={3}
                                placeholder={t('whatsOnYourMind')}
                                title={t('entryReferenceHint')}
                                value={newEntryText}
                                onChange={(e) => setNewEntryText(e.target.value)}
                                {...mentions.fieldProps}
                            />
                            {mentionSuggestions}
                        </div>
                    )}
                </div>
                {dictation.preview}
                {setMood && setFeelings && (
                    <EntryMoodField
                        id="composer-mood"
                        mood={mood}
                        onMoodChange={setMood}
                        feelings={feelings}
                        onFeelingsChange={setFeelings}
                        theme={theme}
                        t={t}
                    />
                )}
                {location && setLocation && (
                    <EntryLocationField id="composer-location" value={location} onChange={setLocation} inputClass={inputClass} theme={theme} language={language ?? 'en'} t={t} />
                )}
                {setTimeCapsule && (
                    <TimeCapsuleField id="composer-capsule" value={timeCapsule} onChange={changeTimeCapsule} inputClass={inputClass} theme={theme} t={t} />
                )}
                <LifeEventComposerField id="composer-life-event" value={lifeEvent} onChange={setLifeEvent} sealed={timeCapsule !== null} inputClass={inputClass} theme={theme} t={t} />
                {dayEvents}
                <div className="flex flex-wrap gap-4 items-end">
                    <div className="w-40 z-10">
                        <label htmlFor="composer-date" className="sr-only">{t('entryDateLabel')}</label>
                        <TypedDatePicker
                            id="composer-date"
                            selected={selectedDate}
                            onChange={(date: Date | null) => date && setSelectedDate(date)}
                            className={inputClass}
                            dateFormat="yyyy-MM-dd"
                        />
                    </div>
                    {setTimeOfDay && (
                        <EntryTimeField
                            id="composer-time"
                            value={timeOfDay}
                            onChange={setTimeOfDay}
                            inputClass={inputClass}
                            theme={theme}
                            t={t}
                        />
                    )}
                    <div className="flex-1 relative z-20">
                        <TagPicker
                            availableTags={allTags}
                            selectedTags={tags}
                            tagMetadata={tagMetadata}
                            onChange={setTags}
                            placeholder={t('tagPickerPlaceholder')}
                            t={t}
                            theme={theme}
                        />
                    </div>
                    {aiOn && onSuggestTags && (
                        <button
                            type="button"
                            onClick={() => {
                                onSuggestTags();
                            }}
                            disabled={suggestingTags}
                            className={aiActionButtonClass('amber', theme)}
                            title={t('autoTagDescription')}
                        >
                            <AiSparkleIcon />
                            <span>{suggestingTags ? t('suggestingTags') : t('suggestTags')}</span>
                        </button>
                    )}
                    {aiOn && onFixWriting && (
                        <button
                            type="button"
                            onClick={() => {
                                onFixWriting();
                            }}
                            disabled={fixingWriting}
                            className={aiActionButtonClass('teal', theme)}
                        >
                            <AiSparkleIcon />
                            <span>{fixingWriting ? t('fixingWriting') : t('fixWriting')}</span>
                        </button>
                    )}
                    {onPromptCardsDrawnChange && (
                        <PromptCardsMenu
                            language={resolveLanguage(language)}
                            drawn={promptCardsDrawn}
                            disabled={!promptCardsReady}
                            onDrawnChange={onPromptCardsDrawnChange}
                            onSelect={(question) => setNewEntryText((current) => appendPrompt(current, question))}
                            theme={theme}
                            t={t}
                        />
                    )}
                    {aiOn && onGetInspiration && (
                        <GetInspiredMenu
                            onGenerate={onGetInspiration}
                            onSelect={(question) => setNewEntryText((current) => appendPrompt(current, question))}
                            theme={theme}
                            t={t}
                        />
                    )}
                    <button
                        type="button"
                        onClick={() => setFormat(f => f === 'plain' ? 'markdown' : 'plain')}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition ${markdownToggleClass}`}
                        title={format === 'markdown' ? t('markdownEnabled') : t('markdownDisabled')}
                    >
                        <span className="font-mono text-sm font-bold">MD</span>
                    </button>
                    <FocusModeLauncher
                        text={newEntryText}
                        onTextChange={setNewEntryText}
                        theme={theme}
                        fontColor={fontColor}
                        lineSpacing={lineSpacing}
                        letterSpacing={letterSpacing}
                        fontFamily={fontFamily}
                        fontSize={fontSize}
                        language={language}
                        placeholder={t('whatsOnYourMind')}
                        t={t}
                    />
                    {dictation.button}
                    {onAddFile && (
                        <AttachmentUpload
                            pendingFiles={pendingFiles || []}
                            uploadedAttachments={uploadedAttachments || []}
                            onAddFile={onAddFile}
                            onRemovePendingFile={onRemovePendingFile || (() => {})}
                            onRemoveUploadedAttachment={onRemoveUploadedAttachment || (() => {})}
                            onInsertImage={format === 'markdown' ? inlineImages.open : undefined}
                            theme={theme}
                            t={t}
                        />
                    )}
                    {alsoIn}
                    <EntryVisibilityControls
                        visibility={visibility ?? 'private'}
                        onToggle={() => setVisibility(nextToggledVisibility)}
                        toggleDisabled={timeCapsule !== null || !publicSharing || (!publicFeed && visibility !== 'selected')}
                        toggleTitle={visibilityTitle}
                        audience={audience}
                        onChooseAudience={setAudience && ((chosen) => {
                            setAudience(chosen);
                            setVisibility('selected');
                        })}
                        selectedDisabled={timeCapsule !== null || !publicSharing}
                        theme={theme}
                        language={resolveLanguage(language)}
                        t={t}
                    />
                    <button
                        type="submit"
                        className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold px-6 py-2 rounded-lg transition transform hover:scale-105 active:scale-95 shadow-md"
                    >
                        <span className="codicon codicon-save" aria-hidden="true" />
                        {t('save')}
                    </button>
                    {draft && <ComposerDraftStatusText status={draft.status} theme={theme} t={t} />}
                </div>
            </form>
            {inlineImages.dialog}
            {formError && (
                <div role="alert" className={`mt-3 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm ${tintedTextClass('red', theme)}`}>
                    {t(formError)}
                </div>
            )}
        </div>
    );
}

export default EntryForm;
