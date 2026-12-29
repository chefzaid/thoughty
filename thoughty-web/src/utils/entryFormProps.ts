import type { Config } from '../types';
import type { AuthenticatedRoutesProps, BuildAuthenticatedRoutesPropsParams } from './appShellProps';
import { diaryOffersAi } from './diaryAi';
import {
  createEntryTemplate,
  getEntryTemplates,
  parseCustomEntryTemplates,
  serializeCustomEntryTemplates,
  type EntryTemplateDraft,
} from './entryTemplates';

type EntryFormSources = Pick<
  BuildAuthenticatedRoutesPropsParams,
  'config' | 'configLoaded' | 'configRead' | 'entryFormState' | 'handleGetInspiration' | 'tagMetadata' | 'updateConfig'
> & {
  /** Every tag the writer has, used or only created, for the composer's tag picker. */
  readonly knownTags: string[];
  /** Saves over the stored settings only after they were read from the API. */
  readonly saveOverStoredConfig: (newConfig: Config) => Promise<boolean>;
};

/** The journal composer's props: draft fields, templates, AI helpers, and attachments. */
export function buildEntryFormProps({
  config,
  configLoaded,
  configRead,
  entryFormState,
  handleGetInspiration,
  knownTags,
  saveOverStoredConfig,
  tagMetadata,
  updateConfig,
}: Readonly<EntryFormSources>): AuthenticatedRoutesProps['journalRouteProps']['entryForm'] {
  return {
    entryTemplates: getEntryTemplates(config.entryTemplates, config.language),
    // The name dialog says itself when the template could not be saved (or, with the settings unread, was not)
    onSaveTemplate: (draft: EntryTemplateDraft) => {
      if (!configRead) return Promise.resolve(false);
      const currentTemplates = parseCustomEntryTemplates(config.entryTemplates);
      const nextTemplates = [...currentTemplates, createEntryTemplate(draft)];
      return updateConfig({
        ...config,
        entryTemplates: serializeCustomEntryTemplates(nextTemplates),
      });
    },
    onDeleteTemplate: (templateId: string) => {
      const nextTemplates = parseCustomEntryTemplates(config.entryTemplates)
        .filter((template) => template.id !== templateId);
      return saveOverStoredConfig({
        ...config,
        entryTemplates: serializeCustomEntryTemplates(nextTemplates),
      });
    },
    newEntryText: entryFormState.newEntryText,
    setNewEntryText: entryFormState.setNewEntryText,
    title: entryFormState.title,
    setTitle: entryFormState.setTitle,
    timeOfDay: entryFormState.timeOfDay,
    setTimeOfDay: entryFormState.setTimeOfDay,
    mood: entryFormState.mood,
    setMood: entryFormState.setMood,
    feelings: entryFormState.feelings,
    setFeelings: entryFormState.setFeelings,
    // The place field shows only while Places on entries is turned on in Profile
    ...(config.entryLocation === true && { location: entryFormState.location, setLocation: entryFormState.setLocation }),
    timeCapsule: entryFormState.timeCapsule,
    setTimeCapsule: entryFormState.setTimeCapsule,
    // An Achievement or Misfortune is marked as a life event once saved, only while Life tracking is on
    ...(entryFormState.setLifeEvent && { lifeEvent: entryFormState.lifeEvent, setLifeEvent: entryFormState.setLifeEvent }),
    selectedDate: entryFormState.selectedDate,
    setSelectedDate: entryFormState.setSelectedDate,
    tags: entryFormState.tags,
    setTags: entryFormState.setTags,
    visibility: entryFormState.visibility,
    setVisibility: entryFormState.setVisibility,
    audience: entryFormState.audience,
    setAudience: entryFormState.setAudience,
    alsoInDiaryIds: entryFormState.alsoInDiaryIds,
    setAlsoInDiaryIds: entryFormState.setAlsoInDiaryIds,
    format: entryFormState.format,
    setFormat: entryFormState.setFormat,
    allTags: knownTags,
    tagMetadata,
    formError: entryFormState.formError,
    suggestingTags: entryFormState.suggestingTags,
    // A diary with AI off offers no AI action in the composer; one that asks each time asks before Auto Tag and
    // Rephrase, and offers no Get Inspired, which reads the tags of many entries
    onSuggestTags: diaryOffersAi(entryFormState.diaryAiMode, 'tag') ? entryFormState.handleSuggestTags : undefined,
    fixingWriting: entryFormState.fixingWriting,
    onFixWriting: diaryOffersAi(entryFormState.diaryAiMode, 'writing') ? entryFormState.handleFixWriting : undefined,
    // Get Inspired reads many entries' tags, so a diary that asks each time leaves it out
    onGetInspiration: ['on', 'local'].includes(entryFormState.diaryAiMode) ? handleGetInspiration : undefined,
    promptCardsDrawn: config.promptCardsDrawn,
    // A card drawn before the settings arrive would be drawn from an empty deck history and saved over it
    promptCardsReady: configLoaded,
    // A draw that fails to save (or, with the settings unread, is not saved) only lets a card come back sooner
    onPromptCardsDrawnChange: (promptCardsDrawn: string) => {
      if (configRead) void updateConfig({ ...config, promptCardsDrawn });
    },
    onSubmit: entryFormState.handleSubmit,
    pendingFiles: entryFormState.pendingFiles,
    uploadedAttachments: entryFormState.uploadedAttachments,
    onAddFile: entryFormState.addPendingFile,
    onRemovePendingFile: entryFormState.removePendingFile,
    onRemoveUploadedAttachment: entryFormState.removeUploadedAttachment,
    draft: entryFormState.draft,
    diaryTemplateName: entryFormState.diaryTemplateName,
  };
}
