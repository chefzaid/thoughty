import type { Dispatch, SetStateAction } from 'react';
import { useAutoGrowTextarea } from '../../hooks/useAutoGrowTextarea';
import type { Attachment } from '../../types';
import { useDictationField } from '../Dictation/useDictationField';
import { useInlineImageInsert } from '../InlineImages/useInlineImageInsert';
import { useMentionAutocomplete } from '../People/useMentionAutocomplete';

type TranslationFn = (key: string, params?: Record<string, string | number>) => string;

interface EntryWritingSurfaceOptions {
    readonly text: string;
    readonly setText: Dispatch<SetStateAction<string>>;
    readonly pendingFiles?: File[];
    readonly attachments?: Attachment[];
    readonly language?: string;
    readonly theme?: 'light' | 'dark';
    readonly t: TranslationFn;
}

/**
 * Shared writing-surface hooks for both the entry composer and the inline entry editor:
 * auto-growing textarea, inline image insertion, `@mention` autocomplete, and voice dictation.
 */
export function useEntryWritingSurface({
    text,
    setText,
    pendingFiles,
    attachments,
    language,
    theme,
    t,
}: EntryWritingSurfaceOptions) {
    const writingArea = useAutoGrowTextarea(text);
    const inlineImages = useInlineImageInsert({
        text,
        setText,
        pendingFiles: pendingFiles ?? [],
        attachments: attachments ?? [],
        theme,
        t,
    });
    const mentions = useMentionAutocomplete(text, setText);
    const dictation = useDictationField({
        fieldRef: inlineImages.fieldRef,
        text,
        setText,
        language,
        theme,
        t,
    });

    return { writingArea, inlineImages, mentions, dictation };
}

export type EntryWritingSurface = ReturnType<typeof useEntryWritingSurface>;
