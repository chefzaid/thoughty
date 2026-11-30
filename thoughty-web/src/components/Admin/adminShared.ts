import type { TranslationFunction } from '../../types';

/** The page props every Admin page takes. */
export interface AdminPageProps {
    readonly theme?: 'light' | 'dark';
    readonly language?: string;
    readonly t: TranslationFunction;
}

/**
 * The shape of an OpenRouter model id, as the API checks it (`AI_MODEL_ID_PATTERN` in the server's `ai-tasks.ts`):
 * a lowercase provider, a slash and the model's name, with an optional variant.
 */
export const AI_MODEL_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}\/[A-Za-z0-9][A-Za-z0-9._~+-]{0,119}(?::[A-Za-z0-9._-]{1,15})?$/;

/** How long an admin's note on an AI access change may be (`SetAiAccessDto`). */
export const AI_ACCESS_NOTE_MAX_LENGTH = 500;
