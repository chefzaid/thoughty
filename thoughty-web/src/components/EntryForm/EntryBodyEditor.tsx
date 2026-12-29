import type { CSSProperties, Dispatch, SetStateAction } from 'react';
import type { LetterSpacingPreference, LineSpacingPreference } from '../../types';
import { MAX_ENTRY_TITLE_LENGTH } from '../../utils/entryTime';
import { resolveLanguage } from '../../utils/language';
import LazyMarkdownField from '../MarkdownEditor/LazyMarkdownField';
import MentionSuggestions from '../People/MentionSuggestions';
import type { EntryWritingSurface } from './useEntryWritingSurface';

type TranslationFn = (key: string, params?: Record<string, string | number>) => string;

interface EntryBodyEditorProps {
    readonly surface: EntryWritingSurface;
    readonly text: string;
    readonly setText: Dispatch<SetStateAction<string>>;
    readonly format: 'plain' | 'markdown';
    readonly title?: string;
    readonly setTitle?: Dispatch<SetStateAction<string>>;
    readonly titleId: string;
    readonly titleClassName: string;
    readonly titleStyle: CSSProperties;
    readonly textareaClassName: string;
    readonly writingStyle: CSSProperties;
    readonly spacing?: { lineSpacing?: LineSpacingPreference; letterSpacing?: LetterSpacingPreference };
    readonly placeholder?: string;
    readonly hintTitle?: string;
    readonly ariaLabel?: string;
    readonly language?: string;
    readonly theme?: 'light' | 'dark';
    readonly t: TranslationFn;
}

/**
 * Shared entry title + plain/Markdown body editor with `@mention` suggestions and live dictation preview.
 * Used by both `EntryForm` (composer) and `EditForm` (inline editor).
 */
export function EntryBodyEditor({
    surface,
    text,
    setText,
    format,
    title = '',
    setTitle,
    titleId,
    titleClassName,
    titleStyle,
    textareaClassName,
    writingStyle,
    spacing,
    placeholder,
    hintTitle,
    ariaLabel,
    language,
    theme,
    t,
}: EntryBodyEditorProps) {
    const { writingArea, inlineImages, mentions, dictation } = surface;
    const mentionSuggestions = (
        <MentionSuggestions
            suggestions={mentions.suggestions}
            theme={theme}
            language={resolveLanguage(language)}
            t={t}
        />
    );

    const renderPlainTextarea = (includeAriaLabel: boolean) => (
        <textarea
            ref={writingArea.ref}
            onPointerUp={writingArea.onPointerUp}
            className={textareaClassName}
            style={writingStyle}
            rows={3}
            placeholder={placeholder}
            title={hintTitle}
            aria-label={includeAriaLabel ? ariaLabel : undefined}
            value={text}
            onChange={(event) => setText(event.target.value)}
            {...mentions.fieldProps}
        />
    );

    return (
        <>
            {setTitle && (
                <div>
                    <label htmlFor={titleId} className="sr-only">{t('entryTitleLabel')}</label>
                    <input
                        id={titleId}
                        type="text"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        maxLength={MAX_ENTRY_TITLE_LENGTH}
                        placeholder={t('entryTitlePlaceholder')}
                        className={titleClassName}
                        style={titleStyle}
                    />
                </div>
            )}
            <div ref={inlineImages.fieldRef} {...mentions.wrapperProps}>
                {format === 'markdown' ? (
                    <LazyMarkdownField
                        fallback={renderPlainTextarea(false)}
                        suggestions={mentionSuggestions}
                        theme={theme}
                        value={text}
                        onChange={(val) => setText(val ?? '')}
                        preview="edit"
                        height={200}
                        textareaProps={{
                            ...(placeholder ? { placeholder } : {}),
                            ...(hintTitle ? { title: hintTitle } : {}),
                            ...(ariaLabel ? { 'aria-label': ariaLabel } : {}),
                            style: { color: writingStyle.color },
                            ...mentions.fieldProps,
                        }}
                        spacing={spacing}
                        onInsertImage={inlineImages.open}
                        t={t}
                    />
                ) : (
                    <div className="relative">
                        {renderPlainTextarea(true)}
                        {mentionSuggestions}
                    </div>
                )}
            </div>
            {dictation.preview}
        </>
    );
}
