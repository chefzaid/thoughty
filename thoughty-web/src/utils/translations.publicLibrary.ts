import type { Language } from './translations';

/** The public pages that show the memoir questions and the built-in templates to anyone, and their footer links. */
export type PublicLibraryTranslationKey =
  | 'footerMemoirQuestions'
  | 'footerJournalTemplates'
  | 'questionsPageMetaTitle'
  | 'questionsPageMetaDescription'
  | 'questionsPageEyebrow'
  | 'questionsPageTitle'
  | 'questionsPageSubtitle'
  | 'questionsPageYearTitle'
  | 'questionsPageYearCount_one'
  | 'questionsPageYearCount_other'
  | 'questionsPageThemesTitle'
  | 'questionsPageThemesHint'
  | 'questionsPageLoading'
  | 'questionsPageError'
  | 'questionsPageRetry'
  | 'questionsPageCtaTitle'
  | 'questionsPageCtaBody'
  | 'questionsPageStart'
  | 'questionsPageOpen'
  | 'questionsPageTemplatesLink'
  | 'templatesPageMetaTitle'
  | 'templatesPageMetaDescription'
  | 'templatesPageEyebrow'
  | 'templatesPageTitle'
  | 'templatesPageSubtitle'
  | 'templatesPageListLabel'
  | 'templatesPageTagsLabel'
  | 'templatesPageSeal_one'
  | 'templatesPageSeal_other'
  | 'templatesPageCtaTitle'
  | 'templatesPageCtaBody'
  | 'templatesPageStart'
  | 'templatesPageOpen'
  | 'templatesPageQuestionsLink';

export const publicLibraryTranslations: Record<Language, Record<PublicLibraryTranslationKey, string>> = {
  en: {
    footerMemoirQuestions: 'Memoir questions',
    footerJournalTemplates: 'Journal templates',
    questionsPageMetaTitle: 'Memoir questions to ask your parents, and yourself',
    questionsPageMetaDescription: 'Every question of the Thoughty guided memoir, chapter by chapter from childhood to the lessons of a life, to ask a parent or grandparent or to answer yourself.',
    questionsPageEyebrow: 'Guided memoir',
    questionsPageTitle: 'Questions to ask your parents, and yourself.',
    questionsPageSubtitle: 'Good questions bring back the stories that would otherwise be lost. Ask them at the table or on a phone call, or answer them yourself, one a week.',
    questionsPageYearTitle: 'A year of questions',
    questionsPageYearCount_one: '{count} question, one a week, in the order of a life.',
    questionsPageYearCount_other: '{count} questions, one a week, in the order of a life.',
    questionsPageThemesTitle: 'Themes to add',
    questionsPageThemesHint: 'Chapters a writer adds to their year when they belong to the story.',
    questionsPageLoading: 'Loading the questions...',
    questionsPageError: 'The questions could not be loaded. Try again in a moment.',
    questionsPageRetry: 'Try again',
    questionsPageCtaTitle: 'Turn the answers into a book',
    questionsPageCtaBody: 'Thoughty brings one question a week, keeps every answer private, and turns the answers into a book to print or share.',
    questionsPageStart: 'Start your memoir',
    questionsPageOpen: 'Open your memoir',
    questionsPageTemplatesLink: 'Keeping a daily journal instead? See the journal templates',
    templatesPageMetaTitle: 'Journal templates and prompts',
    templatesPageMetaDescription: 'Free journal templates from Thoughty: gratitude, daily reflection, morning intentions, weekly review, decision notes, a letter to your future self and more, each with its prompts.',
    templatesPageEyebrow: 'Journal templates',
    templatesPageTitle: 'Journal templates for the days you do not know where to start.',
    templatesPageSubtitle: 'Each template opens a new entry with a few prompts to answer, from a short gratitude list to a letter to your future self.',
    templatesPageListLabel: 'Templates',
    templatesPageTagsLabel: 'Tags',
    templatesPageSeal_one: 'Offers to seal the entry as a time capsule for {count} year.',
    templatesPageSeal_other: 'Offers to seal the entry as a time capsule for {count} years.',
    templatesPageCtaTitle: 'Write with a template',
    templatesPageCtaBody: 'Pick one when you write an entry, make one the default of a diary, or write your own.',
    templatesPageStart: 'Start your journal',
    templatesPageOpen: 'Open your journal',
    templatesPageQuestionsLink: 'Writing a life story? See the memoir questions',
  },
  fr: {
    footerMemoirQuestions: 'Questions de mémoires',
    footerJournalTemplates: 'Modèles de journal',
    questionsPageMetaTitle: 'Questions à poser à vos parents, et à vous-même',
    questionsPageMetaDescription: 'Toutes les questions des mémoires guidés de Thoughty, chapitre par chapitre de l’enfance aux leçons d’une vie, à poser à un parent ou à un grand-parent, ou à vous-même.',
    questionsPageEyebrow: 'Mémoires guidés',
    questionsPageTitle: 'Des questions à poser à vos parents, et à vous-même.',
    questionsPageSubtitle: 'Les bonnes questions font revenir les histoires qui se perdraient sinon. Posez-les à table ou au téléphone, ou répondez-y vous-même, une par semaine.',
    questionsPageYearTitle: 'Une année de questions',
    questionsPageYearCount_one: '{count} question, une par semaine, dans l’ordre d’une vie.',
    questionsPageYearCount_other: '{count} questions, une par semaine, dans l’ordre d’une vie.',
    questionsPageThemesTitle: 'Thèmes à ajouter',
    questionsPageThemesHint: 'Des chapitres que l’on ajoute à son année quand ils font partie de son histoire.',
    questionsPageLoading: 'Chargement des questions...',
    questionsPageError: 'Les questions n’ont pas pu être chargées. Réessayez dans un instant.',
    questionsPageRetry: 'Réessayer',
    questionsPageCtaTitle: 'Faites de vos réponses un livre',
    questionsPageCtaBody: 'Thoughty apporte une question par semaine, garde chaque réponse privée et fait de vos réponses un livre à imprimer ou à partager.',
    questionsPageStart: 'Commencer vos mémoires',
    questionsPageOpen: 'Ouvrir vos mémoires',
    questionsPageTemplatesLink: 'Vous tenez plutôt un journal quotidien ? Voir les modèles de journal',
    templatesPageMetaTitle: 'Modèles et pistes d’écriture pour votre journal',
    templatesPageMetaDescription: 'Des modèles de journal gratuits par Thoughty : journal de gratitude, réflexion du jour, intentions du matin, bilan de la semaine, notes de décision, lettre à mon moi futur et d’autres, chacun avec ses pistes d’écriture.',
    templatesPageEyebrow: 'Modèles de journal',
    templatesPageTitle: 'Des modèles de journal pour les jours où l’on ne sait pas par où commencer.',
    templatesPageSubtitle: 'Chaque modèle ouvre une nouvelle entrée avec quelques pistes auxquelles répondre, d’une courte liste de gratitude à une lettre à votre moi futur.',
    templatesPageListLabel: 'Modèles',
    templatesPageTagsLabel: 'Tags',
    templatesPageSeal_one: 'Propose de sceller l’entrée en capsule temporelle pour {count} an.',
    templatesPageSeal_other: 'Propose de sceller l’entrée en capsule temporelle pour {count} ans.',
    templatesPageCtaTitle: 'Écrivez à partir d’un modèle',
    templatesPageCtaBody: 'Choisissez-en un en écrivant une entrée, faites-en le modèle par défaut d’un journal, ou créez le vôtre.',
    templatesPageStart: 'Commencer votre journal',
    templatesPageOpen: 'Ouvrir votre journal',
    templatesPageQuestionsLink: 'Vous écrivez l’histoire d’une vie ? Voir les questions de mémoires',
  },
  es: {
    footerMemoirQuestions: 'Preguntas para las memorias',
    footerJournalTemplates: 'Plantillas de diario',
    questionsPageMetaTitle: 'Preguntas de memorias para hacer a tus padres, y a ti',
    questionsPageMetaDescription:
      'Todas las preguntas de las memorias guiadas de Thoughty, capítulo a capítulo desde la infancia hasta las lecciones de una vida, para hacérselas a un padre, una madre, un abuelo o una abuela, o para responderlas tú.',
    questionsPageEyebrow: 'Memorias guiadas',
    questionsPageTitle: 'Preguntas para hacer a tus padres, y a ti.',
    questionsPageSubtitle:
      'Las buenas preguntas recuperan las historias que, de otro modo, se perderían. Hazlas en la mesa o por teléfono, o respóndelas tú, una por semana.',
    questionsPageYearTitle: 'Un año de preguntas',
    questionsPageYearCount_one: '{count} pregunta, una por semana, en el orden de una vida.',
    questionsPageYearCount_other: '{count} preguntas, una por semana, en el orden de una vida.',
    questionsPageThemesTitle: 'Temas que añadir',
    questionsPageThemesHint: 'Capítulos que una persona añade a su año cuando forman parte de su historia.',
    questionsPageLoading: 'Cargando las preguntas...',
    questionsPageError: 'No se pudieron cargar las preguntas. Vuelve a intentarlo en un momento.',
    questionsPageRetry: 'Volver a intentarlo',
    questionsPageCtaTitle: 'Convierte las respuestas en un libro',
    questionsPageCtaBody:
      'Thoughty trae una pregunta por semana, guarda cada respuesta en privado y convierte las respuestas en un libro para imprimir o compartir.',
    questionsPageStart: 'Empieza tus memorias',
    questionsPageOpen: 'Abre tus memorias',
    questionsPageTemplatesLink: '¿Prefieres llevar un diario? Mira las plantillas de diario',
    templatesPageMetaTitle: 'Plantillas e ideas para tu diario',
    templatesPageMetaDescription:
      'Plantillas de diario gratuitas de Thoughty: gratitud, reflexión del día, intenciones de la mañana, repaso semanal, notas de decisión, una carta a tu yo del futuro y más, cada una con sus preguntas.',
    templatesPageEyebrow: 'Plantillas de diario',
    templatesPageTitle: 'Plantillas de diario para los días en que no sabes por dónde empezar.',
    templatesPageSubtitle:
      'Cada plantilla abre una entrada nueva con algunas preguntas que responder, desde una breve lista de gratitud hasta una carta a tu yo del futuro.',
    templatesPageListLabel: 'Plantillas',
    templatesPageTagsLabel: 'Etiquetas',
    templatesPageSeal_one: 'Ofrece sellar la entrada como cápsula del tiempo durante {count} año.',
    templatesPageSeal_other: 'Ofrece sellar la entrada como cápsula del tiempo durante {count} años.',
    templatesPageCtaTitle: 'Escribe con una plantilla',
    templatesPageCtaBody:
      'Elige una al escribir una entrada, convierte una en la predeterminada de un diario, o escribe la tuya.',
    templatesPageStart: 'Empieza tu diario',
    templatesPageOpen: 'Abre tu diario',
    templatesPageQuestionsLink: '¿Escribes la historia de una vida? Mira las preguntas para las memorias',
  },
};
