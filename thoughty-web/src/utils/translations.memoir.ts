import type { Language } from './translations';

export type MemoirTranslationKey =
  | 'memoir'
  | 'memoirTagline'
  | 'memoirIntroTitle'
  | 'memoirIntroBody'
  | 'memoirIntroStats'
  | 'memoirStartTitle'
  | 'memoirDiaryLabel'
  | 'memoirNewDiaryOption'
  | 'memoirDiaryNameLabel'
  | 'memoirDefaultDiaryName'
  | 'memoirWeeklyEmail'
  | 'memoirThemesLegend'
  | 'memoirThemesHint'
  | 'memoirThemeQuestions_one'
  | 'memoirThemeQuestions_other'
  | 'memoirWeekdayLabel'
  | 'memoirDeliveryHint'
  | 'memoirStart'
  | 'memoirStarting'
  | 'memoirStartError'
  | 'memoirLoadError'
  | 'memoirThisWeek'
  | 'memoirAnswerQuestion'
  | 'memoirSkip'
  | 'memoirSkipHint'
  | 'memoirSnooze'
  | 'memoirSnoozeHint'
  | 'memoirSnoozed'
  | 'memoirBackOn'
  | 'memoirAllSetAside'
  | 'memoirAnswered'
  | 'memoirOpenAnswer'
  | 'memoirAnsweredThisWeek'
  | 'memoirNextQuestion'
  | 'memoirComplete'
  | 'memoirPausedNotice'
  | 'memoirEmailUnavailable'
  | 'memoirNoDiary'
  | 'memoirYourAnswer'
  | 'memoirAnswerPlaceholder'
  | 'memoirPrivateNote'
  | 'memoirRecord'
  | 'memoirStopRecording'
  | 'memoirRecordingTime'
  | 'memoirRecordingReady'
  | 'memoirDiscardRecording'
  | 'memoirUploadRecording'
  | 'memoirTranscribe'
  | 'memoirTranscribing'
  | 'memoirTranscribeError'
  | 'memoirMicrophoneError'
  | 'memoirRecordingTooLarge'
  | 'memoirUploadError'
  | 'memoirSaveAnswer'
  | 'memoirSaving'
  | 'memoirAnswerSaved'
  | 'memoirAnswerEmpty'
  | 'memoirAnswerError'
  | 'memoirProgressTitle'
  | 'memoirAnsweredCount'
  | 'memoirWords'
  | 'memoirPages'
  | 'memoirChaptersStarted'
  | 'memoirChapterProgress'
  | 'memoirMakeBook'
  | 'memoirAllQuestions'
  | 'memoirAllQuestionsHint'
  | 'memoirThisWeekBadge'
  | 'memoirSettings'
  | 'memoirSaveSettings'
  | 'memoirSettingsSaved'
  | 'memoirSaveError'
  | 'memoirPause'
  | 'memoirResume'
  | 'memoirLeave'
  | 'memoirLeaveTitle'
  | 'memoirLeaveMessage';

export const memoirTranslations: Record<Language, Record<MemoirTranslationKey, string>> = {
  en: {
    memoir: 'Memoir',
    memoirTagline: 'Tell your life story, one question a week.',
    memoirIntroTitle: 'Your life story, written one week at a time',
    memoirIntroBody:
      'Every week, Thoughty asks you one question about your childhood, your family, love and friendship, your work, the places you have lived, and the lessons life has taught you. Write or record your answers: they stay private in your memoir diary and become the chapters of a book you can keep or pass on.',
    memoirIntroStats: '{questions} questions in {chapters} chapters',
    memoirStartTitle: 'Start your memoir',
    memoirDiaryLabel: 'Where should your answers go?',
    memoirNewDiaryOption: 'A new private diary',
    memoirDiaryNameLabel: 'Diary name',
    memoirDefaultDiaryName: 'My memoir',
    memoirWeeklyEmail: 'Email me each week’s question',
    memoirThemesLegend: 'Themes to add',
    memoirThemesHint: 'Each theme adds its questions to your weekly ones, at its place in your life story.',
    memoirThemeQuestions_one: '{count} question',
    memoirThemeQuestions_other: '{count} questions',
    memoirWeekdayLabel: 'New question every',
    memoirDeliveryHint: 'Questions arrive at 9:00 in your time zone ({timeZone}).',
    memoirStart: 'Start my memoir',
    memoirStarting: 'Starting…',
    memoirStartError: 'Your memoir could not be started.',
    memoirLoadError: 'Your memoir could not be loaded.',
    memoirThisWeek: 'This week’s question',
    memoirAnswerQuestion: 'Answer',
    memoirSkip: 'Skip this question',
    memoirSkipHint: 'Skip: it comes round again only after all the others.',
    memoirSnooze: 'Not this week',
    memoirSnoozeHint: 'Not this week: it comes back in four weeks.',
    memoirSnoozed: 'Set aside. This question comes back on {date}.',
    memoirBackOn: 'Back on {date}',
    memoirAllSetAside: 'Every question left is set aside for now. The first one comes back on {date}, and you can answer any of them below meanwhile.',
    memoirAnswered: 'Answered',
    memoirOpenAnswer: 'Read in journal',
    memoirAnsweredThisWeek: 'You have answered this week’s question. The next one arrives on {date}.',
    memoirNextQuestion: 'Next question: {date}',
    memoirComplete: 'You have answered every question. Your memoir is ready to become a book.',
    memoirPausedNotice: 'Weekly questions are paused.',
    memoirEmailUnavailable: 'Weekly emails cannot reach you yet, so find each new question here.',
    memoirNoDiary: 'Your memoir diary was deleted. Choose a diary in the settings below to keep answering.',
    memoirYourAnswer: 'Your answer',
    memoirAnswerPlaceholder: 'Take your time, and write it the way you would tell it.',
    memoirPrivateNote: 'Answers are saved as private entries in your memoir diary.',
    memoirRecord: 'Record my answer',
    memoirStopRecording: 'Stop recording',
    memoirRecordingTime: 'Recording {time}',
    memoirRecordingReady: 'Recording ready ({detail})',
    memoirDiscardRecording: 'Remove recording',
    memoirUploadRecording: 'Upload a recording',
    memoirTranscribe: 'Turn the recording into text',
    memoirTranscribing: 'Transcribing…',
    memoirTranscribeError: 'The recording could not be turned into text. You can still save it with your answer.',
    memoirMicrophoneError: 'The microphone is not available. Check the browser permission, or upload a recording instead.',
    memoirRecordingTooLarge: 'Recordings are limited to {uploadFileMb} MB.',
    memoirUploadError: 'The recording could not be uploaded.',
    memoirSaveAnswer: 'Save answer',
    memoirSaving: 'Saving…',
    memoirAnswerSaved: 'Answer saved to your memoir.',
    memoirAnswerEmpty: 'Write an answer or record one first.',
    memoirAnswerError: 'Your answer could not be saved.',
    memoirProgressTitle: 'Your progress',
    memoirAnsweredCount: '{answered} of {total} questions answered',
    memoirWords: 'Words',
    memoirPages: 'Book pages (estimate)',
    memoirChaptersStarted: 'Chapters started',
    memoirChapterProgress: '{chapter}: {answered} of {total} answered',
    memoirMakeBook: 'Turn my memoir into a book',
    memoirAllQuestions: 'All questions',
    memoirAllQuestionsHint: 'Answer any question, in any order.',
    memoirThisWeekBadge: 'This week',
    memoirSettings: 'Memoir settings',
    memoirSaveSettings: 'Save settings',
    memoirSettingsSaved: 'Settings saved.',
    memoirSaveError: 'The change could not be saved.',
    memoirPause: 'Pause weekly questions',
    memoirResume: 'Resume weekly questions',
    memoirLeave: 'Stop the memoir',
    memoirLeaveTitle: 'Stop the guided memoir?',
    memoirLeaveMessage:
      'Weekly questions and emails stop. Your answers stay in your journal, and they count again if you start the memoir later.',
  },
  fr: {
    memoir: 'Mémoires',
    memoirTagline: 'Racontez l’histoire de votre vie, une question par semaine.',
    memoirIntroTitle: 'L’histoire de votre vie, écrite semaine après semaine',
    memoirIntroBody:
      'Chaque semaine, Thoughty vous pose une question sur votre enfance, votre famille, l’amour et l’amitié, votre travail, les lieux où vous avez vécu et les leçons que la vie vous a apprises. Écrivez ou enregistrez vos réponses : elles restent privées dans votre journal de mémoires et deviennent les chapitres d’un livre à garder ou à transmettre.',
    memoirIntroStats: '{questions} questions en {chapters} chapitres',
    memoirStartTitle: 'Commencer vos mémoires',
    memoirDiaryLabel: 'Où ranger vos réponses ?',
    memoirNewDiaryOption: 'Un nouveau journal privé',
    memoirDiaryNameLabel: 'Nom du journal',
    memoirDefaultDiaryName: 'Mes mémoires',
    memoirWeeklyEmail: 'M’envoyer la question de chaque semaine par e-mail',
    memoirThemesLegend: 'Thèmes à ajouter',
    memoirThemesHint: 'Chaque thème ajoute ses questions à celles de la semaine, à sa place dans le récit de votre vie.',
    memoirThemeQuestions_one: '{count} question',
    memoirThemeQuestions_other: '{count} questions',
    memoirWeekdayLabel: 'Nouvelle question chaque',
    memoirDeliveryHint: 'Les questions arrivent à 9 h dans votre fuseau horaire ({timeZone}).',
    memoirStart: 'Commencer mes mémoires',
    memoirStarting: 'Démarrage…',
    memoirStartError: 'Vos mémoires n’ont pas pu être commencées.',
    memoirLoadError: 'Vos mémoires n’ont pas pu être chargées.',
    memoirThisWeek: 'La question de la semaine',
    memoirAnswerQuestion: 'Répondre',
    memoirSkip: 'Passer cette question',
    memoirSkipHint: 'Passer : elle ne revient qu’après toutes les autres.',
    memoirSnooze: 'Pas cette semaine',
    memoirSnoozeHint: 'Pas cette semaine : elle revient dans quatre semaines.',
    memoirSnoozed: 'Mise de côté. Cette question revient le {date}.',
    memoirBackOn: 'De retour le {date}',
    memoirAllSetAside: 'Toutes les questions restantes sont mises de côté pour l’instant. La première revient le {date}, et vous pouvez répondre à n’importe laquelle plus bas en attendant.',
    memoirAnswered: 'Répondu',
    memoirOpenAnswer: 'Lire dans le journal',
    memoirAnsweredThisWeek: 'Vous avez répondu à la question de la semaine. La prochaine arrive le {date}.',
    memoirNextQuestion: 'Prochaine question : {date}',
    memoirComplete: 'Vous avez répondu à toutes les questions. Vos mémoires sont prêtes à devenir un livre.',
    memoirPausedNotice: 'Les questions hebdomadaires sont en pause.',
    memoirEmailUnavailable: 'Les e-mails hebdomadaires ne peuvent pas encore vous parvenir : retrouvez chaque nouvelle question ici.',
    memoirNoDiary: 'Votre journal de mémoires a été supprimé. Choisissez un journal dans les réglages ci-dessous pour continuer à répondre.',
    memoirYourAnswer: 'Votre réponse',
    memoirAnswerPlaceholder: 'Prenez votre temps, et écrivez-le comme vous le raconteriez.',
    memoirPrivateNote: 'Les réponses sont enregistrées comme entrées privées dans votre journal de mémoires.',
    memoirRecord: 'Enregistrer ma réponse à voix haute',
    memoirStopRecording: 'Arrêter l’enregistrement',
    memoirRecordingTime: 'Enregistrement {time}',
    memoirRecordingReady: 'Enregistrement prêt ({detail})',
    memoirDiscardRecording: 'Supprimer l’enregistrement',
    memoirUploadRecording: 'Importer un enregistrement',
    memoirTranscribe: 'Transcrire l’enregistrement en texte',
    memoirTranscribing: 'Transcription…',
    memoirTranscribeError: 'L’enregistrement n’a pas pu être transcrit. Vous pouvez quand même le garder avec votre réponse.',
    memoirMicrophoneError: 'Le micro n’est pas disponible. Vérifiez l’autorisation du navigateur, ou importez un enregistrement.',
    memoirRecordingTooLarge: 'Les enregistrements sont limités à {uploadFileMb} Mo.',
    memoirUploadError: 'L’enregistrement n’a pas pu être envoyé.',
    memoirSaveAnswer: 'Enregistrer la réponse',
    memoirSaving: 'Enregistrement…',
    memoirAnswerSaved: 'Réponse ajoutée à vos mémoires.',
    memoirAnswerEmpty: 'Écrivez ou enregistrez d’abord une réponse.',
    memoirAnswerError: 'Votre réponse n’a pas pu être enregistrée.',
    memoirProgressTitle: 'Votre progression',
    memoirAnsweredCount: '{answered} questions répondues sur {total}',
    memoirWords: 'Mots',
    memoirPages: 'Pages du livre (estimation)',
    memoirChaptersStarted: 'Chapitres commencés',
    memoirChapterProgress: '{chapter} : {answered} sur {total} répondues',
    memoirMakeBook: 'Faire de mes mémoires un livre',
    memoirAllQuestions: 'Toutes les questions',
    memoirAllQuestionsHint: 'Répondez à n’importe quelle question, dans l’ordre de votre choix.',
    memoirThisWeekBadge: 'Cette semaine',
    memoirSettings: 'Réglages des mémoires',
    memoirSaveSettings: 'Enregistrer les réglages',
    memoirSettingsSaved: 'Réglages enregistrés.',
    memoirSaveError: 'La modification n’a pas pu être enregistrée.',
    memoirPause: 'Mettre les questions en pause',
    memoirResume: 'Reprendre les questions',
    memoirLeave: 'Arrêter les mémoires',
    memoirLeaveTitle: 'Arrêter les mémoires guidées ?',
    memoirLeaveMessage:
      'Les questions et les e-mails hebdomadaires s’arrêtent. Vos réponses restent dans votre journal et comptent à nouveau si vous reprenez les mémoires plus tard.',
  },
  es: {
    memoir: 'Memorias',
    memoirTagline: 'Cuenta la historia de tu vida, una pregunta por semana.',
    memoirIntroTitle: 'La historia de tu vida, escrita semana a semana',
    memoirIntroBody:
      'Cada semana, Thoughty te hace una pregunta sobre tu infancia, tu familia, el amor y la amistad, tu trabajo, los lugares donde has vivido y las lecciones que te ha dado la vida. Escribe o graba tus respuestas: se quedan en privado en tu diario de memorias y se convierten en los capítulos de un libro que puedes conservar o transmitir.',
    memoirIntroStats: '{questions} preguntas en {chapters} capítulos',
    memoirStartTitle: 'Empieza tus memorias',
    memoirDiaryLabel: '¿Adónde van tus respuestas?',
    memoirNewDiaryOption: 'Un nuevo diario privado',
    memoirDiaryNameLabel: 'Nombre del diario',
    memoirDefaultDiaryName: 'Mis memorias',
    memoirWeeklyEmail: 'Enviarme por correo la pregunta de cada semana',
    memoirThemesLegend: 'Temas que añadir',
    memoirThemesHint: 'Cada tema añade sus preguntas a las semanales, en su lugar en la historia de tu vida.',
    memoirThemeQuestions_one: '{count} pregunta',
    memoirThemeQuestions_other: '{count} preguntas',
    memoirWeekdayLabel: 'Nueva pregunta cada',
    memoirDeliveryHint: 'Las preguntas llegan a las 9:00 en tu zona horaria ({timeZone}).',
    memoirStart: 'Empezar mis memorias',
    memoirStarting: 'Empezando…',
    memoirStartError: 'No se pudieron empezar tus memorias.',
    memoirLoadError: 'No se pudieron cargar tus memorias.',
    memoirThisWeek: 'La pregunta de esta semana',
    memoirAnswerQuestion: 'Responder',
    memoirSkip: 'Saltar esta pregunta',
    memoirSkipHint: 'Saltar: vuelve solo después de todas las demás.',
    memoirSnooze: 'Esta semana no',
    memoirSnoozeHint: 'Esta semana no: vuelve dentro de cuatro semanas.',
    memoirSnoozed: 'Pregunta apartada. Vuelve el {date}.',
    memoirBackOn: 'Vuelve el {date}',
    memoirAllSetAside:
      'Todas las preguntas que quedan están apartadas por ahora. La primera vuelve el {date}, y mientras tanto puedes responder cualquiera de las de abajo.',
    memoirAnswered: 'Respondida',
    memoirOpenAnswer: 'Leer en el diario',
    memoirAnsweredThisWeek: 'Ya respondiste la pregunta de esta semana. La siguiente llega el {date}.',
    memoirNextQuestion: 'Próxima pregunta: {date}',
    memoirComplete: 'Respondiste todas las preguntas. Tus memorias están listas para convertirse en un libro.',
    memoirPausedNotice: 'Las preguntas semanales están en pausa.',
    memoirEmailUnavailable:
      'Los correos semanales todavía no pueden llegarte, así que encontrarás aquí cada pregunta nueva.',
    memoirNoDiary:
      'Se eliminó el diario de tus memorias. Elige un diario en los ajustes de abajo para seguir respondiendo.',
    memoirYourAnswer: 'Tu respuesta',
    memoirAnswerPlaceholder: 'Tómate tu tiempo y escríbelo como lo contarías.',
    memoirPrivateNote: 'Las respuestas se guardan como entradas privadas en el diario de tus memorias.',
    memoirRecord: 'Grabar mi respuesta',
    memoirStopRecording: 'Detener la grabación',
    memoirRecordingTime: 'Grabando {time}',
    memoirRecordingReady: 'Grabación lista ({detail})',
    memoirDiscardRecording: 'Quitar la grabación',
    memoirUploadRecording: 'Subir una grabación',
    memoirTranscribe: 'Convertir la grabación en texto',
    memoirTranscribing: 'Transcribiendo…',
    memoirTranscribeError: 'No se pudo convertir la grabación en texto. Aún puedes guardarla con tu respuesta.',
    memoirMicrophoneError: 'El micrófono no está disponible. Revisa el permiso del navegador, o sube una grabación.',
    memoirRecordingTooLarge: 'Las grabaciones tienen un límite de {uploadFileMb} MB.',
    memoirUploadError: 'No se pudo subir la grabación.',
    memoirSaveAnswer: 'Guardar la respuesta',
    memoirSaving: 'Guardando…',
    memoirAnswerSaved: 'Respuesta guardada en tus memorias.',
    memoirAnswerEmpty: 'Escribe o graba primero una respuesta.',
    memoirAnswerError: 'No se pudo guardar tu respuesta.',
    memoirProgressTitle: 'Tu progreso',
    memoirAnsweredCount: '{answered} de {total} preguntas respondidas',
    memoirWords: 'Palabras',
    memoirPages: 'Páginas del libro (estimación)',
    memoirChaptersStarted: 'Capítulos empezados',
    memoirChapterProgress: '{chapter}: {answered} de {total} respondidas',
    memoirMakeBook: 'Convertir mis memorias en un libro',
    memoirAllQuestions: 'Todas las preguntas',
    memoirAllQuestionsHint: 'Responde cualquier pregunta, en el orden que quieras.',
    memoirThisWeekBadge: 'Esta semana',
    memoirSettings: 'Ajustes de las memorias',
    memoirSaveSettings: 'Guardar los ajustes',
    memoirSettingsSaved: 'Ajustes guardados.',
    memoirSaveError: 'No se pudo guardar el cambio.',
    memoirPause: 'Pausar las preguntas semanales',
    memoirResume: 'Reanudar las preguntas semanales',
    memoirLeave: 'Dejar las memorias',
    memoirLeaveTitle: '¿Dejar las memorias guiadas?',
    memoirLeaveMessage:
      'Las preguntas y los correos semanales se detienen. Tus respuestas se quedan en tu diario, y vuelven a contar si empiezas las memorias más adelante.',
  },
};
