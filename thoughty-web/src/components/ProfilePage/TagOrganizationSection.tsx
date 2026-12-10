import { useMemo, type Dispatch, type SetStateAction } from 'react';
import './TagOrganizationSection.css';
import TagBadge from '../TagBadge/TagBadge';
import type { ProfileConfig, TranslationFunction } from './types';
import { resolveLanguage } from '../../utils/language';
import { pluralPhrase } from '../../utils/pluralPhrase';
import {
  getDefaultTagColor,
  listKnownTags,
  normalizeTagCategory,
  normalizeTagColor,
  normalizeTagKey,
  parseTagMetadata,
  serializeTagMetadata,
} from '../../utils/tagMetadata';

interface TagOrganizationSectionProps {
  readonly allTags: string[];
  readonly localConfig: ProfileConfig;
  readonly setLocalConfig: Dispatch<SetStateAction<ProfileConfig>>;
  readonly renameDrafts: Record<string, string>;
  readonly setRenameDrafts: Dispatch<SetStateAction<Record<string, string>>>;
  readonly tagUsage?: Record<string, number>;
  /**
   * How many of the co-writers' entries of the diaries shared with the writer use each tag. A tag only they use is
   * theirs to rename or delete (ADR 0026), so its name is read-only here and it has no delete.
   */
  readonly sharedTagUsage?: Record<string, number>;
  /** How many of the writer's Life tracking log items carry each tag: a rename or a delete changes them too. */
  readonly lifeItemUsage?: Record<string, number>;
  readonly onDeleteTag?: (tag: string) => void;
  readonly isDark: boolean;
  readonly t: TranslationFunction;
}

/** How a tag is used: by the writer's entries, their log items and the co-writers' entries, or not at all. */
function usageText(
  { usageCount, itemCount, sharedCount }: { usageCount: number; itemCount: number; sharedCount: number },
  language: ReturnType<typeof resolveLanguage>,
  t: TranslationFunction,
): string {
  const parts = [
    usageCount > 0 ? pluralPhrase(t, 'tagUsageCount', usageCount, language) : null,
    itemCount > 0 ? pluralPhrase(t, 'tagLifeItemCount', itemCount, language) : null,
    sharedCount > 0 ? pluralPhrase(t, 'tagSharedUsageCount', sharedCount, language) : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(' · ') : t('tagUnused');
}

function TagOrganizationSection({
  allTags,
  localConfig,
  setLocalConfig,
  renameDrafts,
  setRenameDrafts,
  tagUsage = {},
  sharedTagUsage = {},
  lifeItemUsage = {},
  onDeleteTag,
  isDark,
  t,
}: Readonly<TagOrganizationSectionProps>) {
  const metadata = useMemo(() => parseTagMetadata(localConfig.tagMetadata), [localConfig.tagMetadata]);

  const tags = useMemo(() => listKnownTags(allTags, metadata), [allTags, metadata]);

  const updateMetadata = (tag: string, nextColor?: string | null, nextCategory?: string | null): void => {
    const key = normalizeTagKey(tag);
    const mergedMetadata = { ...metadata };
    const category = normalizeTagCategory(nextCategory ?? mergedMetadata[key]?.category ?? '');
    const requestedColor = nextColor === undefined
      ? mergedMetadata[key]?.color ?? null
      : nextColor;
    let color = normalizeTagColor(requestedColor);

    if (category && !color) {
      color = getDefaultTagColor(tag);
    }

    if (!color && !category) {
      delete mergedMetadata[key];
    } else {
      mergedMetadata[key] = {
        ...(color ? { color } : {}),
        ...(category ? { category } : {}),
      };
    }

    setLocalConfig((prev) => ({
      ...prev,
      tagMetadata: serializeTagMetadata(mergedMetadata),
    }));
  };

  return (
    <div className="profile-section">
      <div className="section-header">
        <svg xmlns="http://www.w3.org/2000/svg" className="section-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h10M7 12h6m-6 5h10M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" />
        </svg>
        <h2 className="section-title">{t('tagOrganization')}</h2>
      </div>
      <div className="section-content">
        {tags.length === 0 ? (
          <div className={`tag-manager-empty ${isDark ? 'dark' : 'light'}`}>{t('noTagsToOrganize')}</div>
        ) : (
          <div className="tag-manager-grid">
            {tags.map((tag) => {
              const currentMetadata = metadata[normalizeTagKey(tag)] ?? {};
              const color = currentMetadata.color ?? getDefaultTagColor(tag);
              const previewTag = (renameDrafts[tag] ?? tag).trim() || tag;
              const usageCount = tagUsage[tag] ?? 0;
              const sharedCount = sharedTagUsage[tag] ?? 0;
              const itemCount = lifeItemUsage[tag] ?? 0;
              const sharedOnly = usageCount === 0 && itemCount === 0 && sharedCount > 0;
              const sharedNoteId = `tag-shared-only-${normalizeTagKey(tag)}`;
              const language = resolveLanguage(localConfig.language);

              return (
                <div key={tag} className={`tag-manager-row ${isDark ? 'dark' : 'light'}`}>
                  <div className="tag-manager-preview">
                    <div className="tag-manager-title-row">
                      <TagBadge
                        tag={previewTag}
                        theme={isDark ? 'dark' : 'light'}
                        color={color}
                        category=""
                        showHash
                        size="xs"
                        className="tag-manager-inline-badge"
                      />
                    </div>
                    <span className="tag-manager-usage">
                      {usageText({ usageCount, itemCount, sharedCount }, language, t)}
                    </span>
                    {sharedOnly && <p id={sharedNoteId} className="tag-manager-shared-note">{t('tagSharedOnly')}</p>}
                  </div>
                  <div className="tag-manager-fields">
                    <label className="tag-manager-field">
                      <span className="setting-label">{t('tagNameLabel')}</span>
                      <input
                        type="text"
                        name={`tag-name-${normalizeTagKey(tag)}`}
                        aria-label={`${t('tagNameLabel')} ${tag}`}
                        value={renameDrafts[tag] ?? tag}
                        readOnly={sharedOnly}
                        aria-describedby={sharedOnly ? sharedNoteId : undefined}
                        placeholder={t('renameTagPlaceholder')}
                        onChange={(event) => {
                          const nextValue = event.target.value;
                          setRenameDrafts((prev) => ({
                            ...prev,
                            [tag]: nextValue,
                          }));
                        }}
                        className={`setting-input ${isDark ? 'dark' : 'light'}`}
                      />
                    </label>
                    <label className="tag-manager-field">
                      <span className="setting-label">{t('tagCategory')}</span>
                      <input
                        type="text"
                        name={`tag-category-${normalizeTagKey(tag)}`}
                        aria-label={`${t('tagCategory')} ${tag}`}
                        value={currentMetadata.category ?? ''}
                        placeholder={t('tagCategoryPlaceholder')}
                        onChange={(event) => updateMetadata(tag, currentMetadata.color ?? null, event.target.value)}
                        className={`setting-input ${isDark ? 'dark' : 'light'}`}
                      />
                    </label>
                    <label className="tag-manager-field tag-manager-color-field">
                      <span className="setting-label">{t('tagColor')}</span>
                      <div className={`tag-manager-color-input ${isDark ? 'dark' : 'light'}`}>
                        <input
                          type="color"
                          name={`tag-color-${normalizeTagKey(tag)}`}
                          aria-label={`${t('tagColor')} ${tag}`}
                          value={color}
                          onChange={(event) => updateMetadata(tag, event.target.value, currentMetadata.category ?? '')}
                        />
                        <span>{currentMetadata.color ?? color}</span>
                      </div>
                    </label>
                  </div>
                  <div className="tag-manager-row-actions">
                    <button
                      type="button"
                      onClick={() => updateMetadata(tag, null, '')}
                      className={`tag-manager-reset ${isDark ? 'dark' : 'light'}`}
                      title={t('resetTagAppearance')}
                      aria-label={`${t('resetTagAppearance')} ${tag}`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 6H5v4" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M5.75 9.25A7 7 0 1112 19a6.96 6.96 0 01-4.95-2.05" />
                      </svg>
                    </button>
                    {onDeleteTag && !sharedOnly && (
                      <button
                        type="button"
                        onClick={() => onDeleteTag(tag)}
                        className={`tag-manager-reset tag-manager-delete ${isDark ? 'dark' : 'light'}`}
                        title={t('deleteTag')}
                        aria-label={`${t('deleteTag')} ${tag}`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12M9 7V4h6v3" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default TagOrganizationSection;