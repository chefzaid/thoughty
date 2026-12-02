import type { Language } from './translations';

export type DiaryAiTranslationKey =
  | 'diaryAiMode'
  | 'diaryAiModeOn'
  | 'diaryAiModeOff'
  | 'diaryAiModeAsk'
  | 'diaryAiModeLocal'
  | 'diaryAiModeHint'
  | 'diaryAiOffSummary'
  | 'diaryAiAskSummary'
  | 'diaryAiLocalSummary'
  | 'diaryAiOffNotice'
  | 'diaryAiAskNotice'
  | 'diaryAiLocalNotice'
  | 'diaryAiOffLeftOut'
  | 'aiConsentTitle'
  | 'aiConsentIntro'
  | 'aiConsentProvider'
  | 'aiConsentProviderDefault'
  | 'aiConsentTags'
  | 'aiConsentQuestion'
  | 'aiConsentAskedBefore'
  | 'aiConsentConversation'
  | 'aiConsentYou'
  | 'aiConsentAssistant'
  | 'aiConsentRecordingIntro'
  | 'aiConsentRecordingLength'
  | 'aiConsentTranscriptionProvider'
  | 'aiConsentSend';

/** The AI privacy mode of a diary, in Manage Diaries, what the journal-wide AI actions say of it, and the consent dialog. */
export const diaryAiTranslations: Record<Language, Record<DiaryAiTranslationKey, string>> = {
  en: {
    diaryAiMode: 'AI',
    diaryAiModeOn: 'On',
    diaryAiModeOff: 'Off',
    diaryAiModeAsk: 'Ask each time',
    diaryAiModeLocal: 'My own model only',
    diaryAiModeHint: 'With AI off, no AI feature reads this diary: its entries, their tags and files stay out of every AI action, chat, summary and analysis. Ask each time shows exactly what an AI action on one entry would send, and sends nothing until you confirm; the features that read the whole journal leave the diary out. My own model only sends Rephrase, Auto Tag and Summarize from this browser to the model server you run (set it up in Profile › AI Configuration); Thoughty’s AI never reads the diary.',
    diaryAiOffSummary: 'AI off: no AI feature reads this diary',
    diaryAiAskSummary: 'AI asks first: each request shows what it sends',
    diaryAiLocalSummary: 'Your own model only: Thoughty’s AI never reads this diary',
    diaryAiOffNotice: 'AI is off for this diary: no AI feature reads its entries.',
    diaryAiAskNotice: 'This diary asks before each AI request, so the AI features that read many entries at once leave it out.',
    diaryAiLocalNotice: 'This diary uses only your own AI model, so Thoughty’s AI features that read many entries at once leave it out.',
    diaryAiOffLeftOut: 'Diaries with AI off, asking each time or on your own model are left out.',
    aiConsentTitle: 'Send this to the AI?',
    aiConsentIntro: 'This diary asks before each AI request. This is exactly what will be sent, with Thoughty’s instructions for the task:',
    aiConsentProvider: 'It goes to OpenRouter, for the model {model}.',
    aiConsentProviderDefault: 'It goes to OpenRouter, for the model Thoughty uses by default.',
    aiConsentTags: 'Tags it already has',
    aiConsentQuestion: 'The question',
    aiConsentAskedBefore: 'Questions already offered',
    aiConsentConversation: 'The conversation, your new message last',
    aiConsentYou: 'You:',
    aiConsentAssistant: 'AI:',
    aiConsentRecordingIntro: 'This diary asks before each AI request. This recording will be sent to be turned into text:',
    aiConsentRecordingLength: '{name} ({length})',
    aiConsentTranscriptionProvider: 'It goes to OpenRouter, for the speech-to-text model Thoughty uses.',
    aiConsentSend: 'Send',
  },
  fr: {
    diaryAiMode: 'IA',
    diaryAiModeOn: 'Activée',
    diaryAiModeOff: 'Désactivée',
    diaryAiModeAsk: 'Demander à chaque fois',
    diaryAiModeLocal: 'Mon propre modèle uniquement',
    diaryAiModeHint: "Avec l'IA désactivée, aucune fonction d'IA ne lit ce journal : ses entrées, leurs tags et leurs fichiers restent hors de toute action, discussion, résumé et analyse d'IA. Demander à chaque fois montre exactement ce qu'une action d'IA sur une entrée enverrait, et n'envoie rien avant votre confirmation ; les fonctions qui lisent tout le journal laissent ce journal de côté. Mon propre modèle uniquement envoie Reformuler, Auto Tag et Résumer depuis ce navigateur vers le serveur de modèle que vous faites tourner (à configurer dans Profil › Configuration IA) ; l'IA de Thoughty ne lit jamais ce journal.",
    diaryAiOffSummary: "IA désactivée : aucune fonction d'IA ne lit ce journal",
    diaryAiAskSummary: "L'IA demande d'abord : chaque requête montre ce qu'elle envoie",
    diaryAiLocalSummary: "Votre propre modèle uniquement : l'IA de Thoughty ne lit jamais ce journal",
    diaryAiOffNotice: "L'IA est désactivée pour ce journal : aucune fonction d'IA ne lit ses entrées.",
    diaryAiAskNotice: "Ce journal demande avant chaque requête d'IA : les fonctions d'IA qui lisent plusieurs entrées à la fois le laissent donc de côté.",
    diaryAiLocalNotice: "Ce journal n'utilise que votre propre modèle d'IA : les fonctions d'IA de Thoughty qui lisent plusieurs entrées à la fois le laissent donc de côté.",
    diaryAiOffLeftOut: "Les journaux dont l'IA est désactivée, demande à chaque fois ou passe par votre propre modèle sont laissés de côté.",
    aiConsentTitle: "Envoyer ceci à l'IA ?",
    aiConsentIntro: "Ce journal demande avant chaque requête d'IA. Voici exactement ce qui sera envoyé, avec les instructions de Thoughty pour la tâche :",
    aiConsentProvider: 'Il part chez OpenRouter, pour le modèle {model}.',
    aiConsentProviderDefault: 'Il part chez OpenRouter, pour le modèle que Thoughty utilise par défaut.',
    aiConsentTags: "Tags qu'elle a déjà",
    aiConsentQuestion: 'La question',
    aiConsentAskedBefore: 'Questions déjà proposées',
    aiConsentConversation: 'La conversation, votre nouveau message en dernier',
    aiConsentYou: 'Vous :',
    aiConsentAssistant: 'IA :',
    aiConsentRecordingIntro: "Ce journal demande avant chaque requête d'IA. Cet enregistrement sera envoyé pour être transcrit :",
    aiConsentRecordingLength: '{name} ({length})',
    aiConsentTranscriptionProvider: 'Il part chez OpenRouter, pour le modèle de transcription que Thoughty utilise.',
    aiConsentSend: 'Envoyer',
  },
  es: {
    diaryAiMode: 'IA',
    diaryAiModeOn: 'Activada',
    diaryAiModeOff: 'Desactivada',
    diaryAiModeAsk: 'Preguntar cada vez',
    diaryAiModeLocal: 'Solo mi propio modelo',
    diaryAiModeHint:
      'Con la IA desactivada, ninguna función de IA lee este diario: sus entradas, sus etiquetas y sus archivos quedan fuera de toda acción, chat, resumen y análisis de IA. Preguntar cada vez muestra exactamente lo que enviaría una acción de IA sobre una entrada, y no envía nada hasta que lo confirmas; las funciones que leen todo el diario dejan fuera este diario. Solo mi propio modelo envía Reformular, Etiquetar automáticamente y Resumir desde este navegador al servidor de modelos que tú gestionas (configúralo en Perfil › Configuración de la IA); la IA de Thoughty nunca lee el diario.',
    diaryAiOffSummary: 'IA desactivada: ninguna función de IA lee este diario',
    diaryAiAskSummary: 'La IA pregunta primero: cada solicitud muestra lo que envía',
    diaryAiLocalSummary: 'Solo tu propio modelo: la IA de Thoughty nunca lee este diario',
    diaryAiOffNotice: 'La IA está desactivada en este diario: ninguna función de IA lee sus entradas.',
    diaryAiAskNotice:
      'Este diario pregunta antes de cada solicitud a la IA, así que las funciones de IA que leen muchas entradas a la vez lo dejan fuera.',
    diaryAiLocalNotice:
      'Este diario usa solo tu propio modelo de IA, así que las funciones de IA de Thoughty que leen muchas entradas a la vez lo dejan fuera.',
    diaryAiOffLeftOut:
      'Se dejan fuera los diarios con la IA desactivada, que preguntan cada vez o que usan tu propio modelo.',
    aiConsentTitle: '¿Enviar esto a la IA?',
    aiConsentIntro:
      'Este diario pregunta antes de cada solicitud a la IA. Esto es exactamente lo que se enviará, con las instrucciones de Thoughty para la tarea:',
    aiConsentProvider: 'Va a OpenRouter, para el modelo {model}.',
    aiConsentProviderDefault: 'Va a OpenRouter, para el modelo que Thoughty usa por defecto.',
    aiConsentTags: 'Etiquetas que ya tiene',
    aiConsentQuestion: 'La pregunta',
    aiConsentAskedBefore: 'Preguntas ya propuestas',
    aiConsentConversation: 'La conversación, con tu nuevo mensaje al final',
    aiConsentYou: 'Tú:',
    aiConsentAssistant: 'IA:',
    aiConsentRecordingIntro:
      'Este diario pregunta antes de cada solicitud a la IA. Esta grabación se enviará para convertirla en texto:',
    aiConsentRecordingLength: '{name} ({length})',
    aiConsentTranscriptionProvider: 'Va a OpenRouter, para el modelo de voz a texto que usa Thoughty.',
    aiConsentSend: 'Enviar',
  },
};
