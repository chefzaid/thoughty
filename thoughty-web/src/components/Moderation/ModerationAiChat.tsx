import type { ModerationCase } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';

interface ModerationAiChatProps {
    readonly aiChat: NonNullable<ModerationCase['aiChat']>;
    /** The entry's writer, who shared the chat. */
    readonly writer: string;
    readonly language: Language;
    readonly t: TranslationFunction;
}

/**
 * The reports of the AI chat a writer shared under the reported entry: how many, and the chat as it is shared now
 * (folded away until the admin opens it), or that its writer has unshared it since.
 */
function ModerationAiChat({ aiChat, writer, language, t }: ModerationAiChatProps) {
    return (
        <section>
            <h3>{t('moderationAiResultAiChat')}</h3>
            <p>{pluralPhrase(t, 'moderationAiChatReports', aiChat.reportCount, language)}</p>
            {aiChat.messages ? (
                <details className="moderation-ai-chat">
                    <summary>{t('moderationAiChatShow')}</summary>
                    <ol className="privacy-text">
                        {aiChat.messages.map((message, index) => (
                            <li key={`${message.role}:${index}`}>
                                <strong>{message.role === 'user' ? writer : t('aiChatSharedAi')}</strong>
                                {' '}
                                <span className="whitespace-pre-wrap">{message.content}</span>
                            </li>
                        ))}
                    </ol>
                </details>
            ) : (
                <p>{t('moderationAiChatGone')}</p>
            )}
        </section>
    );
}

export default ModerationAiChat;
