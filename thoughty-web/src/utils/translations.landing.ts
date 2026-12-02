import type { Language } from './translations';

/** The landing page (`/`): its header, hero, preview and first sections (what Thoughty does, writing, the memoir). */
export type LandingTranslationKey =
  | 'landingNavLabel'
  | 'landingNavFeatures'
  | 'landingNavMemoir'
  | 'landingNavPrivacy'
  | 'landingNavBlog'
  | 'landingEyebrow'
  | 'landingHeroTitle'
  | 'landingHeroTitleAccent'
  | 'landingSubtitle'
  | 'landingStart'
  | 'landingExplore'
  | 'landingHeroNote'
  | 'landingOpenJournal'
  | 'landingVisualLabel'
  | 'landingVisualDate'
  | 'landingVisualTitle'
  | 'landingVisualMood'
  | 'landingVisualFeelings'
  | 'landingVisualBody'
  | 'landingVisualTaskDone'
  | 'landingVisualTaskOpen'
  | 'landingVisualTagFamily'
  | 'landingVisualTagSummer'
  | 'landingVisualMemoirLabel'
  | 'landingVisualMemoirQuestion'
  | 'landingVisualMemoirVoice'
  | 'landingVisualBookTitle'
  | 'landingVisualBookMeta'
  | 'landingProofPrivateTitle'
  | 'landingProofPrivateBody'
  | 'landingProofAiTitle'
  | 'landingProofAiBody'
  | 'landingProofExportTitle'
  | 'landingProofExportBody'
  | 'landingProofAccessTitle'
  | 'landingProofAccessBody'
  | 'landingPathsKicker'
  | 'landingPathsHeading'
  | 'landingPathJournalLabel'
  | 'landingPathJournalTitle'
  | 'landingPathJournalBody'
  | 'landingPathMemoirLabel'
  | 'landingPathMemoirTitle'
  | 'landingPathMemoirBody'
  | 'landingPathBookLabel'
  | 'landingPathBookTitle'
  | 'landingPathBookBody'
  | 'landingWritingKicker'
  | 'landingWritingTitle'
  | 'landingWritingBody'
  | 'landingWritingPoint1'
  | 'landingWritingPoint2'
  | 'landingWritingPoint3'
  | 'landingWritingVisualText1'
  | 'landingWritingVisualText2'
  | 'landingMemoirKicker'
  | 'landingMemoirTitle'
  | 'landingMemoirBody'
  | 'landingMemoirPoint1'
  | 'landingMemoirPoint2'
  | 'landingMemoirPoint3'
  | 'landingMemoirVisualProgress'
  | 'landingMemoirVisualStats'
  | 'landingChapterChildhood'
  | 'landingChapterGrowingUp'
  | 'landingChapterFamily'
  | 'landingChapterLove'
  | 'landingChapterWork';

export const landingTranslations: Record<Language, Record<LandingTranslationKey, string>> = {
  en: {
    landingNavLabel: 'Page sections',
    landingNavFeatures: 'Features',
    landingNavMemoir: 'Memoir',
    landingNavPrivacy: 'Privacy',
    landingNavBlog: 'Blog',
    landingEyebrow: 'Private journal · Guided memoir · Your own book',
    landingHeroTitle: 'A private journal that',
    landingHeroTitleAccent: 'becomes your life story.',
    landingSubtitle:
      'Write in a calm, focused space. Answer one life-story question a week, in writing or out loud. Thoughty keeps every word private, finds it again in seconds, and turns it into a book you can print and keep.',
    landingStart: 'Start your journal',
    landingExplore: 'See how it works',
    landingHeroNote: 'Free to start · English, French and Spanish · Export everything, anytime',
    landingOpenJournal: 'Open your journal',
    landingVisualLabel: 'Thoughty preview: a journal entry, a memoir question, and a finished book',
    landingVisualDate: 'Sunday, June 14',
    landingVisualTitle: 'The first swim of summer',
    landingVisualMood: 'Mood: good',
    landingVisualFeelings: 'grateful · calm',
    landingVisualBody: 'Cold water, warm sand, and Lea laughing on the jetty. I want to remember how easy today felt.',
    landingVisualTaskDone: 'Call Grandma',
    landingVisualTaskOpen: 'Print the photos',
    landingVisualTagFamily: 'family',
    landingVisualTagSummer: 'summer',
    landingVisualMemoirLabel: 'Memoir · Week 12 of 52',
    landingVisualMemoirQuestion: 'What did your childhood home sound like in the morning?',
    landingVisualMemoirVoice: 'Answer out loud',
    landingVisualBookTitle: 'My life, so far',
    landingVisualBookMeta: '7 chapters · 214 pages',
    landingProofPrivateTitle: 'Private by default',
    landingProofPrivateBody: 'Nothing is shared unless you choose to share it.',
    landingProofAiTitle: 'AI only when you ask',
    landingProofAiBody: 'Every AI feature is optional, with your own key if you prefer.',
    landingProofExportTitle: 'Never locked in',
    landingProofExportBody: 'Import from Day One and Journey, export to seven formats.',
    landingProofAccessTitle: 'Made for everyone',
    landingProofAccessBody: 'Phone or desktop, light or dark, tested against WCAG 2.2 AA.',
    landingPathsKicker: 'What Thoughty does',
    landingPathsHeading: 'One place for everything you want to remember.',
    landingPathJournalLabel: 'Journal',
    landingPathJournalTitle: 'Write today',
    landingPathJournalBody:
      'A calm composer with Markdown, 13 templates, moods and feelings, task lists, photos, and voice notes.',
    landingPathMemoirLabel: 'Memoir',
    landingPathMemoirTitle: 'Tell your story',
    landingPathMemoirBody:
      'Fifty-two questions across seven chapters of a life, one a week. Answer in writing or simply talk.',
    landingPathBookLabel: 'Book',
    landingPathBookTitle: 'Keep it forever',
    landingPathBookBody: 'Turn a diary, a year, or your memoir into a book with chapters and a cover, as PDF or EPUB.',
    landingWritingKicker: 'Writing',
    landingWritingTitle: 'A quiet page that gets out of the way',
    landingWritingBody:
      'Focus mode leaves nothing on screen but your words, with typewriter scrolling, a live word count, and a goal for the session. Start from a template for gratitude, a weekly review, or a hard decision, or just write.',
    landingWritingPoint1: '13 templates, or save your own',
    landingWritingPoint2: 'Several entries a day, each with its own time and title',
    landingWritingPoint3: 'Every edit kept in the revision history',
    landingWritingVisualText1: 'Some days the words come easily.',
    landingWritingVisualText2:
      'Today I want to get it all down before it fades: the light, the noise, what she said at the door.',
    landingMemoirKicker: 'Guided memoir',
    landingMemoirTitle: 'Your life story, one question a week',
    landingMemoirBody:
      'Pick a weekday and a new question arrives at 9:00, by email if you like, from childhood to the lessons you would pass on. Each answer goes into a private memoir diary, chapter by chapter, ready to become a book.',
    landingMemoirPoint1: '52 questions in 7 chapters of a life',
    landingMemoirPoint2: 'Answer out loud, and let AI turn the recording into text',
    landingMemoirPoint3: 'Watch the words and pages add up',
    landingMemoirVisualProgress: '18 of 52 questions answered',
    landingMemoirVisualStats: '9,420 words · about 38 pages',
    landingChapterChildhood: 'Childhood',
    landingChapterGrowingUp: 'Growing up',
    landingChapterFamily: 'Family',
    landingChapterLove: 'Love and friendship',
    landingChapterWork: 'Work',
  },
  fr: {
    landingNavLabel: 'Sections de la page',
    landingNavFeatures: 'Fonctionnalités',
    landingNavMemoir: 'Mémoires',
    landingNavPrivacy: 'Confidentialité',
    landingNavBlog: 'Blog',
    landingEyebrow: 'Journal privé · Mémoires guidées · Votre propre livre',
    landingHeroTitle: 'Un journal privé qui',
    landingHeroTitleAccent: 'devient l’histoire de votre vie.',
    landingSubtitle:
      'Écrivez dans un espace calme et concentré. Répondez chaque semaine à une question sur votre vie, par écrit ou à voix haute. Thoughty garde chaque mot privé, le retrouve en quelques secondes et en fait un livre à imprimer et à garder.',
    landingStart: 'Commencer mon journal',
    landingExplore: 'Voir comment ça marche',
    landingHeroNote: 'Gratuit pour commencer · Français, anglais et espagnol · Tout exporter, à tout moment',
    landingOpenJournal: 'Ouvrir votre journal',
    landingVisualLabel: 'Aperçu de Thoughty : une entrée de journal, une question de mémoires et un livre terminé',
    landingVisualDate: 'Dimanche 14 juin',
    landingVisualTitle: 'Première baignade de l’été',
    landingVisualMood: 'Humeur : bonne',
    landingVisualFeelings: 'gratitude · calme',
    landingVisualBody:
      'L’eau froide, le sable chaud, et Léa qui riait sur la jetée. Je veux me souvenir de cette journée si légère.',
    landingVisualTaskDone: 'Appeler mamie',
    landingVisualTaskOpen: 'Imprimer les photos',
    landingVisualTagFamily: 'famille',
    landingVisualTagSummer: 'été',
    landingVisualMemoirLabel: 'Mémoires · Semaine 12 sur 52',
    landingVisualMemoirQuestion: 'Quels bruits entendait-on le matin dans la maison de votre enfance ?',
    landingVisualMemoirVoice: 'Répondre à voix haute',
    landingVisualBookTitle: 'Ma vie, jusqu’ici',
    landingVisualBookMeta: '7 chapitres · 214 pages',
    landingProofPrivateTitle: 'Privé par défaut',
    landingProofPrivateBody: 'Rien n’est partagé sans que vous le choisissiez.',
    landingProofAiTitle: 'L’IA seulement à la demande',
    landingProofAiBody: 'Chaque fonction d’IA est facultative, avec votre propre clé si vous préférez.',
    landingProofExportTitle: 'Libre de partir',
    landingProofExportBody: 'Importez depuis Day One et Journey, exportez en sept formats.',
    landingProofAccessTitle: 'Pensé pour tous',
    landingProofAccessBody: 'Mobile ou ordinateur, clair ou sombre, testé selon WCAG 2.2 AA.',
    landingPathsKicker: 'Ce que fait Thoughty',
    landingPathsHeading: 'Un seul endroit pour tout ce que vous voulez garder.',
    landingPathJournalLabel: 'Journal',
    landingPathJournalTitle: 'Écrire aujourd’hui',
    landingPathJournalBody:
      'Un éditeur apaisant avec Markdown, 13 modèles, humeurs et émotions, listes de tâches, photos et notes vocales.',
    landingPathMemoirLabel: 'Mémoires',
    landingPathMemoirTitle: 'Raconter votre histoire',
    landingPathMemoirBody:
      'Cinquante-deux questions sur sept chapitres d’une vie, une par semaine. Répondez par écrit ou simplement à voix haute.',
    landingPathBookLabel: 'Livre',
    landingPathBookTitle: 'Le garder pour toujours',
    landingPathBookBody:
      'Transformez un journal, une année ou vos mémoires en livre avec chapitres et couverture, en PDF ou en EPUB.',
    landingWritingKicker: 'Écriture',
    landingWritingTitle: 'Une page calme qui s’efface devant vos mots',
    landingWritingBody:
      'Le mode concentration ne laisse à l’écran que vos mots, avec défilement machine à écrire, compteur de mots en direct et objectif de séance. Partez d’un modèle (gratitude, bilan de la semaine, décision difficile) ou écrivez librement.',
    landingWritingPoint1: '13 modèles, ou enregistrez les vôtres',
    landingWritingPoint2: 'Plusieurs entrées par jour, chacune avec son heure et son titre',
    landingWritingPoint3: 'Chaque modification conservée dans l’historique',
    landingWritingVisualText1: 'Certains jours, les mots viennent tout seuls.',
    landingWritingVisualText2:
      'Aujourd’hui, je veux tout noter avant que ça s’efface : la lumière, le bruit, ce qu’elle a dit sur le pas de la porte.',
    landingMemoirKicker: 'Mémoires guidées',
    landingMemoirTitle: 'L’histoire de votre vie, une question par semaine',
    landingMemoirBody:
      'Choisissez un jour : une nouvelle question arrive à 9 h, par e-mail si vous le souhaitez, de l’enfance aux leçons que vous aimeriez transmettre. Chaque réponse rejoint un journal de mémoires privé, chapitre par chapitre, prêt à devenir un livre.',
    landingMemoirPoint1: '52 questions en 7 chapitres de vie',
    landingMemoirPoint2: 'Répondez à voix haute, et l’IA transcrit l’enregistrement',
    landingMemoirPoint3: 'Voyez les mots et les pages s’accumuler',
    landingMemoirVisualProgress: '18 questions sur 52 répondues',
    landingMemoirVisualStats: '9 420 mots · environ 38 pages',
    landingChapterChildhood: 'Enfance',
    landingChapterGrowingUp: 'Grandir',
    landingChapterFamily: 'Famille',
    landingChapterLove: 'Amour et amitié',
    landingChapterWork: 'Travail',
  },
  es: {
    landingNavLabel: 'Secciones de la página',
    landingNavFeatures: 'Funciones',
    landingNavMemoir: 'Memorias',
    landingNavPrivacy: 'Privacidad',
    landingNavBlog: 'Blog',
    landingEyebrow: 'Diario privado · Memorias guiadas · Tu propio libro',
    landingHeroTitle: 'Un diario privado que',
    landingHeroTitleAccent: 'se convierte en la historia de tu vida.',
    landingSubtitle:
      'Escribe en un espacio tranquilo y sin distracciones. Responde una pregunta sobre tu vida cada semana, por escrito o en voz alta. Thoughty guarda cada palabra en privado, la vuelve a encontrar en segundos y la convierte en un libro que puedes imprimir y conservar.',
    landingStart: 'Empieza tu diario',
    landingExplore: 'Mira cómo funciona',
    landingHeroNote: 'Gratis para empezar · Inglés, francés y español · Exporta todo, cuando quieras',
    landingOpenJournal: 'Abre tu diario',
    landingVisualLabel:
      'Vista previa de Thoughty: una entrada del diario, una pregunta de las memorias y un libro terminado',
    landingVisualDate: 'Domingo, 14 de junio',
    landingVisualTitle: 'El primer baño del verano',
    landingVisualMood: 'Estado de ánimo: bueno',
    landingVisualFeelings: 'gratitud · calma',
    landingVisualBody:
      'Agua fría, arena tibia y Lea riéndose en el muelle. Quiero recordar lo fácil que fue el día de hoy.',
    landingVisualTaskDone: 'Llamar a la abuela',
    landingVisualTaskOpen: 'Imprimir las fotos',
    landingVisualTagFamily: 'familia',
    landingVisualTagSummer: 'verano',
    landingVisualMemoirLabel: 'Memorias · Semana 12 de 52',
    landingVisualMemoirQuestion: '¿Cómo sonaba por la mañana la casa de tu infancia?',
    landingVisualMemoirVoice: 'Responder en voz alta',
    landingVisualBookTitle: 'Mi vida, hasta ahora',
    landingVisualBookMeta: '7 capítulos · 214 páginas',
    landingProofPrivateTitle: 'Privado por defecto',
    landingProofPrivateBody: 'No se comparte nada salvo que tú decidas compartirlo.',
    landingProofAiTitle: 'IA solo cuando la pides',
    landingProofAiBody: 'Todas las funciones de IA son opcionales, con tu propia clave si lo prefieres.',
    landingProofExportTitle: 'Nunca atrapado',
    landingProofExportBody: 'Importa desde Day One y Journey, exporta a siete formatos.',
    landingProofAccessTitle: 'Hecho para todos',
    landingProofAccessBody: 'Teléfono o escritorio, claro u oscuro, probado según WCAG 2.2 AA.',
    landingPathsKicker: 'Lo que hace Thoughty',
    landingPathsHeading: 'Un solo lugar para todo lo que quieres recordar.',
    landingPathJournalLabel: 'Diario',
    landingPathJournalTitle: 'Escribe hoy',
    landingPathJournalBody:
      'Un editor tranquilo con Markdown, 13 plantillas, estados de ánimo y emociones, listas de tareas, fotos y notas de voz.',
    landingPathMemoirLabel: 'Memorias',
    landingPathMemoirTitle: 'Cuenta tu historia',
    landingPathMemoirBody:
      'Cincuenta y dos preguntas en siete capítulos de una vida, una por semana. Responde por escrito o simplemente habla.',
    landingPathBookLabel: 'Libro',
    landingPathBookTitle: 'Consérvalo para siempre',
    landingPathBookBody:
      'Convierte un diario, un año o tus memorias en un libro con capítulos y portada, en PDF o EPUB.',
    landingWritingKicker: 'Escritura',
    landingWritingTitle: 'Una página tranquila que no estorba',
    landingWritingBody:
      'El modo concentración solo deja en pantalla tus palabras, con desplazamiento de máquina de escribir, un recuento de palabras en directo y un objetivo para la sesión. Empieza con una plantilla de gratitud, de repaso semanal o de decisión difícil, o simplemente escribe.',
    landingWritingPoint1: '13 plantillas, o guarda las tuyas',
    landingWritingPoint2: 'Varias entradas al día, cada una con su hora y su título',
    landingWritingPoint3: 'Cada cambio guardado en el historial de versiones',
    landingWritingVisualText1: 'Algunos días las palabras salen solas.',
    landingWritingVisualText2:
      'Hoy quiero anotarlo todo antes de que se borre: la luz, el ruido, lo que dijo en la puerta.',
    landingMemoirKicker: 'Memorias guiadas',
    landingMemoirTitle: 'La historia de tu vida, una pregunta por semana',
    landingMemoirBody:
      'Elige un día de la semana y una pregunta nueva llega a las 9:00, por correo si quieres, desde la infancia hasta las lecciones que te gustaría transmitir. Cada respuesta va a un diario de memorias privado, capítulo a capítulo, lista para convertirse en libro.',
    landingMemoirPoint1: '52 preguntas en 7 capítulos de una vida',
    landingMemoirPoint2: 'Responde en voz alta y deja que la IA convierta la grabación en texto',
    landingMemoirPoint3: 'Mira cómo suman las palabras y las páginas',
    landingMemoirVisualProgress: '18 de 52 preguntas respondidas',
    landingMemoirVisualStats: '9420 palabras · unas 38 páginas',
    landingChapterChildhood: 'Infancia',
    landingChapterGrowingUp: 'Juventud',
    landingChapterFamily: 'Familia',
    landingChapterLove: 'Amor y amistad',
    landingChapterWork: 'Trabajo',
  },
};
