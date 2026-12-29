import { useId, useRef } from 'react';
import type { Config } from '../../types';
import type { TranslationFunction } from '../../utils/translations';
import ModalDialog from '../ModalDialog/ModalDialog';
import { modalCardCancelButtonClass } from '../ModalDialog/modalClasses';
import type { AiConsentModelConfig, AiConsentRequest } from './aiConsent';
import AiConsentPreview from './AiConsentPreview';

interface AiConsentDialogProps {
  /** The request waiting for the writer's answer; the dialog is closed while there is none. */
  readonly request: AiConsentRequest | null;
  readonly config: Pick<Config, 'theme'> & AiConsentModelConfig;
  readonly onAnswer: (agreed: boolean) => void;
  readonly t: TranslationFunction;
}

/**
 * Before an AI request from a diary that asks each time: shows exactly the text it sends, what goes with it and
 * where (or the recording a transcription sends), and sends nothing until the writer confirms. Focus starts on
 * Cancel, and Escape cancels.
 */
export default function AiConsentDialog({ request, config, onAnswer, t }: AiConsentDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const introId = useId();
  const isLight = config.theme === 'light';
  const muted = isLight ? 'text-gray-600' : 'text-gray-400';

  return (
    <ModalDialog
      isOpen={request !== null}
      isDark={!isLight}
      onClose={() => onAnswer(false)}
      initialFocusRef={cancelRef}
      variant="card"
      maxWidthClass="max-w-lg"
      zIndexClass="z-[60]"
      labelledBy={titleId}
      describedBy={introId}
    >
      {request && (
        <>
          <h3 id={titleId} className="text-lg font-semibold mb-2">{t('aiConsentTitle')}</h3>
          <p id={introId} className={`text-sm mb-3 ${muted}`}>
            {t(request.task === 'transcription' ? 'aiConsentRecordingIntro' : 'aiConsentIntro')}
          </p>
          <AiConsentPreview request={request} config={config} isLight={isLight} t={t} />
          <div className="flex justify-end gap-3 mt-5">
            <button
              type="button"
              ref={cancelRef}
              onClick={() => onAnswer(false)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${modalCardCancelButtonClass(!isLight)}`}
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={() => onAnswer(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
            >
              {t('aiConsentSend')}
            </button>
          </div>
        </>
      )}
    </ModalDialog>
  );
}
