import { useState, useRef, useEffect, useCallback, useContext, useId } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { isAiProblem, type AiProblem } from '../../services/api/aiTypes';
import type { Entry } from '../../types';
import { diaryAiMode } from '../../utils/diaryAi';
import { DiaryAiContext } from '../DiaryAi/diaryAiScope';
import { hasCrisisSignal } from '../../utils/crisisSignals';
import { downloadBlob } from '../../utils/downloadFile';
import { scrollBehavior } from '../../utils/motion';
import { mutedTextClass } from '../../utils/tintedText';
import type { TranslationParams } from '../../utils/translations';
import SupportResourcesCard from '../SupportResources/SupportResourcesCard';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import AiChatShareBar from '../SharedAiChat/AiChatShareBar';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

type Translate = (key: string, params?: TranslationParams) => string;

function buildTranscript(entry: Entry, messages: ChatMessage[], t: Translate): string {
  const entryTags = entry.tags.length > 0
    ? t('aiChatTranscriptTags', { tags: entry.tags.join(', ') })
    : t('aiChatTranscriptNoTags');
  const transcriptLines = messages.flatMap((message) => [
    t(message.role === 'user' ? 'aiChatTranscriptUser' : 'aiChatTranscriptAssistant'),
    message.content,
    '',
  ]);

  return [
    t('aiChatTranscriptTitle'),
    '',
    t('aiChatTranscriptEntryId', { id: entry.id }),
    t('aiChatTranscriptDate', { date: entry.date }),
    entryTags,
    '',
    t('aiChatTranscriptEntry'),
    entry.content,
    '',
    t('aiChatTranscriptConversation'),
    '',
    ...transcriptLines,
  ].join('\n').trimEnd();
}

function downloadTranscript(entry: Entry, messages: ChatMessage[], t: Translate): void {
  const transcript = buildTranscript(entry, messages, t);
  const blob = new Blob([transcript], { type: 'text/plain;charset=utf-8' });
  const safeDate = entry.date.replace(/[^0-9-]/g, '-') || 'entry';

  downloadBlob(blob, `thoughty_ai_chat_${safeDate}_entry-${entry.id}.txt`);
}

export interface AiChatModalProps {
  readonly entry: Entry;
  readonly isOpen: boolean;
  readonly onClose: () => void;
  /**
   * Resolves with the reply, null when it failed, the reason to show when there is none (the writer's own model
   * could not answer), or undefined when the writer did not send the message.
   */
  readonly onSend: (entry: Entry, messages: ChatMessage[]) => Promise<string | AiProblem | null | undefined>;
  /** The entry's earlier chat, from the server or, in a diary on the writer's own model, from this browser. */
  readonly onLoadHistory: (entryId: number, diaryId: number | null | undefined) => Promise<ChatMessage[]>;
  readonly theme?: 'light' | 'dark';
  /** Offers to share the chat under the entry (the signed-in app, while public sharing is on). */
  readonly shareable?: boolean;
  readonly t: Translate;
}

/**
 * Chats with the AI about one entry in a modal dialog: focus starts in the message field, Tab
 * stays inside, Escape closes it from anywhere, and focus goes back to where it was. In a diary on the
 * writer's own model it says that the chat goes to that model and stays in this browser; otherwise, with
 * `shareable`, it offers to share the chat under the entry for the entry's readers.
 */
function AiChatModal({ entry, isOpen, onClose, onSend, onLoadHistory, theme = 'dark', shareable = false, t }: AiChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState('');
  const [supportClosed, setSupportClosed] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const isLight = theme === 'light';
  const keptInBrowser = diaryAiMode(useContext(DiaryAiContext), entry.diary_id) === 'local';
  // A chat kept in this browser never reached the server, so there is no copy of it to share
  const canShare = useFeatureFlag('publicSharing') && shareable && !keptInBrowser;

  useDialogFocus({ isOpen, dialogRef, initialFocusRef: inputRef, onClose });

  // Load persisted history from the API when the modal opens or the active entry changes.
  useEffect(() => {
    if (!isOpen) {
      setHistoryLoading(false);
      return;
    }

    let cancelled = false;

    setMessages([]);
    setInput('');
    setError('');
    setSupportClosed(false);
    setLoading(false);
    setHistoryLoading(true);

    void onLoadHistory(entry.id, entry.diary_id)
      .then((loadedMessages) => {
        if (!cancelled) {
          setMessages(loadedMessages);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [entry.id, entry.diary_id, isOpen, onLoadHistory]);

  // The writer's own words, never the AI's, call for the support resources
  const supportCalledFor = !supportClosed && hasCrisisSignal(
    entry.title,
    entry.content,
    ...messages.filter((message) => message.role === 'user').map((message) => message.content),
  );

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: scrollBehavior() });
  }, [messages, loading, historyLoading, supportCalledFor]);

  // The message field is disabled while the history loads, which drops focus out of the dialog;
  // bring it back to the field once it can be typed in, unless the reader moved on inside the dialog.
  useEffect(() => {
    if (isOpen && !historyLoading && !dialogRef.current?.contains(document.activeElement)) {
      inputRef.current?.focus();
    }
  }, [isOpen, historyLoading]);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMessage: ChatMessage = { role: 'user', content: text };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setError('');
    setLoading(true);

    const reply = await onSend(entry, updatedMessages);

    setLoading(false);

    // Not sent (the writer cancelled what a diary that asks each time showed them): the message goes back to the field
    if (reply === undefined) {
      setMessages(messages);
      setInput(text);
      inputRef.current?.focus();
      return;
    }
    if (isAiProblem(reply)) {
      setError(t(reply.problem));
    } else if (reply) {
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } else {
      setError(t('aiChatError'));
    }
  }, [entry, input, loading, messages, onSend, t]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  if (!isOpen) return null;

  const entryPreview = entry.content.length > 200
    ? entry.content.slice(0, 200) + '...'
    : entry.content;
  const assistantMessageClassName = isLight
    ? 'bg-gray-100 text-gray-800 rounded-bl-md'
    : 'bg-gray-700 text-gray-200 rounded-bl-md';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop: a pointer target only; keyboard users close with Escape or the close button. */}
      <button
        type="button"
        className="absolute inset-0 bg-black/50 backdrop-blur-sm cursor-default"
        onClick={onClose}
        aria-hidden="true"
        tabIndex={-1}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative z-10 w-full max-w-2xl mx-4 rounded-xl shadow-2xl border flex flex-col ${
          isLight ? 'bg-white border-gray-200' : 'bg-gray-800 border-gray-700'
        }`}
        style={{ maxHeight: '80vh' }}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-5 py-4 border-b ${
          isLight ? 'border-gray-200' : 'border-gray-700'
        }`}>
          <h3 id={titleId} className={`text-lg font-semibold ${isLight ? 'text-gray-900' : 'text-gray-100'}`}>
            {t('aiChat')}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadTranscript(entry, messages, t)}
              disabled={historyLoading || messages.length === 0}
              className={`rounded-lg px-3 py-1.5 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                isLight
                  ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  : 'bg-gray-700 text-gray-200 hover:bg-gray-600'
              }`}
            >
              {t('exportChatHistory')}
            </button>
            <button type="button"
              onClick={onClose}
              aria-label={t('closeDialog')}
              title={t('closeDialog')}
              className={`p-1.5 rounded-lg transition-colors ${
                isLight ? 'hover:bg-gray-100 text-gray-500' : 'hover:bg-gray-700 text-gray-400'
              }`}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Entry context */}
        <div className={`px-5 py-3 border-b text-sm ${
          isLight ? 'bg-gray-50 border-gray-200 text-gray-600' : 'bg-gray-900/50 border-gray-700 text-gray-400'
        }`}>
          <span className="font-medium">{entry.date}</span>
          {entry.tags.length > 0 && (
            <span className="ml-2 text-xs">#{entry.tags.join(' #')}</span>
          )}
          <p className="privacy-text mt-1 whitespace-pre-wrap line-clamp-3">{entryPreview}</p>
          {keptInBrowser && <p className="mt-2 text-xs" role="note">{t('aiChatKeptInBrowser')}</p>}
          {canShare && !historyLoading && <AiChatShareBar entryId={entry.id} messageCount={messages.length} theme={theme} t={t} />}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 min-h-[200px]">
          {historyLoading && (
            <p className={`text-center text-sm italic ${mutedTextClass(!isLight)}`}>
              {t('aiLoadingHistory')}
            </p>
          )}
          {messages.length === 0 && !loading && !historyLoading && (
            <p className={`text-center text-sm italic ${mutedTextClass(!isLight)}`}>
              {t('aiChatPlaceholder')}
            </p>
          )}
          {messages.map((msg, i) => {
            const messageKey = `${msg.role}:${msg.content}:${messages.slice(0, i).filter((candidate) => (
              candidate.role === msg.role && candidate.content === msg.content
            )).length}`;

            return (
              <div
                key={messageKey}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-md'
                      : assistantMessageClassName
                  }`}
                >
                  <span className="privacy-text">{msg.content}</span>
                </div>
              </div>
            );
          })}
          {loading && (
            <div className="flex justify-start">
              <div className={`px-4 py-2.5 rounded-2xl rounded-bl-md text-sm ${
                isLight ? 'bg-gray-100 text-gray-600' : 'bg-gray-700 text-gray-300'
              }`}>
                {t('aiThinking')}
              </div>
            </div>
          )}
          {error && (
            <div role="alert" className={`px-4 py-2.5 rounded-lg text-sm bg-red-500/10 border border-red-500/30 ${
              isLight ? 'text-red-700' : 'text-red-300'
            }`}>
              {error}
            </div>
          )}
          {supportCalledFor && (
            <SupportResourcesCard onClose={() => setSupportClosed(true)} theme={theme} t={t} headingLevel={4} />
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className={`px-5 py-4 border-t ${isLight ? 'border-gray-200' : 'border-gray-700'}`}>
          <div className="flex gap-3">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('aiChatPlaceholder')}
              aria-label={t('aiChatMessageLabel')}
              rows={1}
              disabled={historyLoading}
              className={`flex-1 resize-none rounded-lg px-4 py-2.5 text-sm border focus:ring-2 focus:ring-blue-500 outline-none ${
                isLight
                  ? 'bg-gray-50 border-gray-300 text-gray-900'
                  : 'bg-gray-900 border-gray-600 text-gray-100'
              }`}
            />
            <button type="button"
              onClick={handleSend}
              disabled={historyLoading || !input.trim() || loading}
              aria-label={t('aiChatSend')}
              title={t('aiChatSend')}
              className="px-4 py-2.5 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AiChatModal;
