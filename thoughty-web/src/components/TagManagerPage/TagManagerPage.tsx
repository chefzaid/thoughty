import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import TagOrganizationSection from '../ProfilePage/TagOrganizationSection';
import PageHeader from '../PageHeader/PageHeader';
import './TagManagerPage.css';
import ConfirmModal from '../ConfirmModal/ConfirmModal';
import type { ProfileConfig, TranslationFunction } from '../ProfilePage/types';
import type { TagUsage } from '../../services/api/entriesService';
import {
  assignMissingTagColors,
  listKnownTags,
  normalizeTagKey,
  parseTagMetadata,
  removeTagMetadata,
  renameTagMetadata,
  serializeTagMetadata,
} from '../../utils/tagMetadata';
import JournalRetagReview from './JournalRetagReview';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import { useTransientMessage } from '../../hooks/useTransientMessage';
import AutoDismiss from '../AutoDismiss/AutoDismiss';
import { resolveLanguage } from '../../utils/language';
import { pluralPhrase } from '../../utils/pluralPhrase';

const MAX_TAG_LENGTH = 50;

interface TagManagerPageProps {
  readonly config: ProfileConfig;
  readonly allTags: string[];
  /** Resolves whether the settings were saved; the app says itself when they were not. */
  readonly onUpdateConfig: (config: ProfileConfig) => Promise<boolean>;
  readonly onRenameTag: (currentTag: string, nextTag: string) => Promise<boolean>;
  readonly onDeleteTag: (tag: string) => Promise<boolean>;
  readonly onLoadTagUsage: () => Promise<TagUsage[] | null>;
  readonly onRetagApplied: () => Promise<void>;
  readonly t: TranslationFunction;
}

function TagManagerPage({
  config,
  allTags,
  onUpdateConfig,
  onRenameTag,
  onDeleteTag,
  onLoadTagUsage,
  onRetagApplied,
  t,
}: Readonly<TagManagerPageProps>) {
  const [localConfig, setLocalConfig] = useState<ProfileConfig>(config);
  // Retagging the journal is AI, left out while AI is switched off
  const aiOn = useFeatureFlag('ai');
  const [renameDrafts, setRenameDrafts] = useState<Record<string, string>>({});
  const saveToast = useTransientMessage();
  const [tagUsage, setTagUsage] = useState<Record<string, number>>({});
  // The co-writers' entries of the diaries shared with the writer, which a rename or a delete leaves alone
  const [sharedTagUsage, setSharedTagUsage] = useState<Record<string, number>>({});
  // The writer's Life tracking log items, whose tags a rename or a delete changes with the entries'
  const [lifeItemUsage, setLifeItemUsage] = useState<Record<string, number>>({});
  const [newTagName, setNewTagName] = useState('');
  const [tagError, setTagError] = useState('');
  const [tagPendingDelete, setTagPendingDelete] = useState<string | null>(null);

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  const refreshTagUsage = useCallback(async (): Promise<void> => {
    const usage = await onLoadTagUsage();
    if (usage) {
      setTagUsage(Object.fromEntries(usage.map(({ tag, count }) => [tag, count])));
      setSharedTagUsage(Object.fromEntries(usage.filter(({ sharedCount }) => sharedCount > 0).map(({ tag, sharedCount }) => [tag, sharedCount])));
      setLifeItemUsage(Object.fromEntries(usage.filter(({ lifeItemCount }) => lifeItemCount > 0).map(({ tag, lifeItemCount }) => [tag, lifeItemCount])));
    }
  }, [onLoadTagUsage]);

  useEffect(() => {
    void refreshTagUsage();
  }, [refreshTagUsage, allTags]);

  const isDark = localConfig.theme !== 'light';
  // The journal's tags and every tag the usage counts, whichever diary the journal last showed
  const usedTags = useMemo(
    () => [...new Set([...allTags, ...Object.keys(tagUsage), ...Object.keys(sharedTagUsage), ...Object.keys(lifeItemUsage)])],
    [allTags, lifeItemUsage, sharedTagUsage, tagUsage],
  );
  const knownTags = useMemo(
    () => listKnownTags(usedTags, parseTagMetadata(localConfig.tagMetadata)),
    [usedTags, localConfig.tagMetadata],
  );
  /** Whether the writer's own entries or log items carry the tag, so the API renames or deletes it on them. */
  const onOwnEntries = (tag: string): boolean =>
    (tagUsage[tag] ?? 0) > 0 || (lifeItemUsage[tag] ?? 0) > 0 || (allTags.includes(tag) && !(tag in sharedTagUsage));

  /** Saves the tag metadata; resolves false, with the page back on the saved settings, when the save fails. */
  const persistTagMetadata = async (tagMetadata: string): Promise<boolean> => {
    const nextConfig = { ...localConfig, tagMetadata };
    if (!(await onUpdateConfig(nextConfig))) {
      return false;
    }
    setLocalConfig(nextConfig);
    return true;
  };

  const handleCreateTag = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const name = newTagName.trim().replace(/^#+/, '').trim().slice(0, MAX_TAG_LENGTH);
    if (!name) {
      return;
    }
    if (knownTags.some((tag) => normalizeTagKey(tag) === normalizeTagKey(name))) {
      setTagError(t('tagAlreadyExists'));
      return;
    }

    void (async () => {
      const metadata = assignMissingTagColors([name], parseTagMetadata(localConfig.tagMetadata));
      if (!(await persistTagMetadata(serializeTagMetadata(metadata)))) {
        return;
      }
      setNewTagName('');
      setTagError('');
    })();
  };

  const confirmDeleteTag = (): void => {
    const tag = tagPendingDelete;
    setTagPendingDelete(null);
    if (!tag) {
      return;
    }

    void (async () => {
      if (onOwnEntries(tag) && !(await onDeleteTag(tag))) {
        setTagError(t('deleteTagFailed'));
        return;
      }

      const metadata = removeTagMetadata(parseTagMetadata(localConfig.tagMetadata), tag);
      if (!(await persistTagMetadata(serializeTagMetadata(metadata)))) {
        return;
      }
      setRenameDrafts(({ [tag]: _removed, ...rest }) => rest);
      setTagError('');
      await refreshTagUsage();
    })();
  };

  const handleSave = (): void => {
    void (async () => {
      const pendingRenames = knownTags
        .map((tag) => ({ currentTag: tag, nextTag: (renameDrafts[tag] ?? tag).trim() }))
        .filter(({ currentTag, nextTag }) => nextTag && normalizeTagKey(nextTag) !== normalizeTagKey(currentTag));

      let nextMetadata = parseTagMetadata(localConfig.tagMetadata);

      for (const { currentTag, nextTag } of pendingRenames) {
        // Tags created on this page have no entries yet, so only their metadata moves.
        if (onOwnEntries(currentTag)) {
          const success = await onRenameTag(currentTag, nextTag);
          if (!success) {
            return;
          }
        }
        nextMetadata = renameTagMetadata(nextMetadata, currentTag, nextTag);
      }

      const nextConfig = {
        ...localConfig,
        tagMetadata: serializeTagMetadata(nextMetadata),
      };

      if (!(await onUpdateConfig(nextConfig))) {
        return;
      }
      setLocalConfig(nextConfig);
      setRenameDrafts({});
      saveToast.show();
    })();
  };

  return (
    <div className={`profile-page ${isDark ? 'dark' : 'light'}`}>
      <PageHeader
        className="tag-manager-header"
        title={t('tags')}
        subtitle={t('tagOrganizationDescription')}
        theme={isDark ? 'dark' : 'light'}
        actions={(
          <>
            {aiOn && <JournalRetagReview isDark={isDark} language={resolveLanguage(config.language)} onApplied={onRetagApplied} t={t} />}
            <button type="button" onClick={handleSave} className="btn-save">
              {t('saveSettings')}
            </button>
          </>
        )}
      />

      <form className={`tag-manager-create ${isDark ? 'dark' : 'light'}`} onSubmit={handleCreateTag}>
        <label className="tag-manager-field tag-manager-create-field">
          <span className="setting-label">{t('newTag')}</span>
          <input
            type="text"
            name="new-tag"
            value={newTagName}
            maxLength={MAX_TAG_LENGTH + 1}
            placeholder={t('newTagPlaceholder')}
            onChange={(event) => {
              setNewTagName(event.target.value);
              setTagError('');
            }}
            className={`setting-input ${isDark ? 'dark' : 'light'}`}
          />
        </label>
        <button type="submit" className="btn-save" disabled={!newTagName.trim()}>
          {t('addTag')}
        </button>
        {tagError && <p className="tag-manager-error" role="alert">{tagError}</p>}
      </form>

      {Object.keys(sharedTagUsage).length > 0 && (
        <p className={`tag-manager-shared-kept ${isDark ? 'dark' : 'light'}`}>{t('tagSharedKept')}</p>
      )}

      <TagOrganizationSection
        allTags={usedTags}
        localConfig={localConfig}
        setLocalConfig={setLocalConfig}
        renameDrafts={renameDrafts}
        setRenameDrafts={setRenameDrafts}
        tagUsage={tagUsage}
        sharedTagUsage={sharedTagUsage}
        lifeItemUsage={lifeItemUsage}
        onDeleteTag={setTagPendingDelete}
        isDark={isDark}
        t={t}
      />

      <ConfirmModal
        isOpen={tagPendingDelete !== null}
        onClose={() => setTagPendingDelete(null)}
        onConfirm={confirmDeleteTag}
        title={t('deleteTag')}
        message={pluralPhrase(
          t,
          'deleteTagConfirm',
          tagPendingDelete ? tagUsage[tagPendingDelete] ?? 0 : 0,
          resolveLanguage(config.language),
          { tag: tagPendingDelete ?? '' },
        )}
        theme={isDark ? 'dark' : 'light'}
        t={t}
      />

      <AutoDismiss message={saveToast} durationMs={3000}>
        <div className="profile-save-toast" role="status">{t('settingsSaved')}</div>
      </AutoDismiss>
    </div>
  );
}

export default TagManagerPage;
