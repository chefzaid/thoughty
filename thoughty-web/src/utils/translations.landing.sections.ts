import type { Language } from './translations';

/** The landing page's later sections: looking back, books, privacy, imports, everything else and the closing call. */
export type LandingSectionsTranslationKey =
  | 'landingLookBackKicker'
  | 'landingLookBackTitle'
  | 'landingLookBackBody'
  | 'landingLookBackPoint1'
  | 'landingLookBackPoint2'
  | 'landingLookBackPoint3'
  | 'landingLookBackVisualMood'
  | 'landingLookBackVisualStreak'
  | 'landingLookBackVisualStreakValue'
  | 'landingLookBackVisualOnThisDay'
  | 'landingLookBackVisualMemory'
  | 'landingBooksKicker'
  | 'landingBooksTitle'
  | 'landingBooksBody'
  | 'landingBooksPoint1'
  | 'landingBooksPoint2'
  | 'landingBooksPoint3'
  | 'landingBooksVisualContents'
  | 'landingPrivacyKicker'
  | 'landingPrivacyTitle'
  | 'landingPrivacyEntriesTitle'
  | 'landingPrivacyEntriesBody'
  | 'landingPrivacyAiTitle'
  | 'landingPrivacyAiBody'
  | 'landingPrivacyExportTitle'
  | 'landingPrivacyExportBody'
  | 'landingImportTitle'
  | 'landingImportBody'
  | 'landingMoreKicker'
  | 'landingMoreHeading'
  | 'landingMoreDiariesTitle'
  | 'landingMoreDiariesBody'
  | 'landingMoreSearchTitle'
  | 'landingMoreSearchBody'
  | 'landingMoreLinksTitle'
  | 'landingMoreLinksBody'
  | 'landingMoreMediaTitle'
  | 'landingMoreMediaBody'
  | 'landingMoreCloudTitle'
  | 'landingMoreCloudBody'
  | 'landingMoreHistoryTitle'
  | 'landingMoreHistoryBody'
  | 'landingMoreAccessTitle'
  | 'landingMoreAccessBody'
  | 'landingMoreLanguageTitle'
  | 'landingMoreLanguageBody'
  | 'landingCtaKicker'
  | 'landingCtaTitle'
  | 'landingCtaBody';

export const landingSectionsTranslations: Record<Language, Record<LandingSectionsTranslationKey, string>> = {
  en: {
    landingLookBackKicker: 'Look back',
    landingLookBackTitle: 'See your year, not just your entries',
    landingLookBackBody:
      'On This Day brings back what you wrote in past years. Stats, a mood chart, and the links between your tags show patterns without any AI. Each year ends with a review you can print as a booklet.',
    landingLookBackPoint1: 'Activity heatmap and writing streaks',
    landingLookBackPoint2: 'Average mood by month and by weekday',
    landingLookBackPoint3: 'A year in review compared with the year before',
    landingLookBackVisualMood: 'Mood this year',
    landingLookBackVisualStreak: 'Longest streak',
    landingLookBackVisualStreakValue: '{count} days',
    landingLookBackVisualOnThisDay: 'On this day in 2023',
    landingLookBackVisualMemory: 'Moved into the flat on Rue Oberkampf. Boxes everywhere, pizza on the floor.',
    landingBooksKicker: 'Books',
    landingBooksTitle: 'From journal to a real book',
    landingBooksBody:
      'Choose a diary, a date range, and the tags that become chapters, or make a yearbook by year or month. With AI, entries are woven into flowing first-person prose, and strict mode adds nothing that is not in your words.',
    landingBooksPoint1: 'A cover with your own photo',
    landingBooksPoint2: 'PDF, EPUB, HTML, or Markdown',
    landingBooksPoint3: 'Save a new version as your story grows',
    landingBooksVisualContents: 'Contents',
    landingPrivacyKicker: 'Privacy',
    landingPrivacyTitle: 'Private by design, helpful when you ask.',
    landingPrivacyEntriesTitle: 'Your words stay yours',
    landingPrivacyEntriesBody:
      'Entries are private by default, and sharing is your choice: publish one to the community feed, share it with people you pick, or stay out of the feed altogether. Add a sign-in code by email, review your active sessions, and download all your data whenever you want.',
    landingPrivacyAiTitle: 'AI on your terms',
    landingPrivacyAiBody:
      'Tagging, rephrasing, summaries, chat, and meaning search are all optional. Bring your own OpenRouter key, pick a model for each task, and follow usage and cost over 30 days.',
    landingPrivacyExportTitle: 'Leave with everything',
    landingPrivacyExportBody:
      'Export to TXT, JSON, Markdown, CSV, PDF, EPUB, or HTML, or as a folder of Markdown files that opens as is in Obsidian.',
    landingImportTitle: 'Coming from Day One or Journey?',
    landingImportBody:
      'Bring your entries with their titles, tags, favorites, and photos. Import the same file again and Thoughty skips what is already there.',
    landingMoreKicker: 'And more',
    landingMoreHeading: 'Everything a lifelong journal needs.',
    landingMoreDiariesTitle: 'A diary for each part of life',
    landingMoreDiariesBody: 'Separate diaries with their own emoji and color, or read them all together.',
    landingMoreSearchTitle: 'Search that understands you',
    landingMoreSearchBody:
      'Full-text search in English, French and Spanish with exact phrases, exclusions, and OR, or search by meaning with AI.',
    landingMoreLinksTitle: 'Entries that link up',
    landingMoreLinksBody: 'Link to any day with [[2024-01-15]] and see which entries point back.',
    landingMoreMediaTitle: 'Photos and voice notes',
    landingMoreMediaBody: 'Attach images, audio, and PDFs to any entry, and transcribe recordings with AI.',
    landingMoreCloudTitle: 'Backups to your cloud',
    landingMoreCloudBody: 'Scheduled sync to Google Drive, OneDrive, or Dropbox.',
    landingMoreHistoryTitle: 'Nothing lost by accident',
    landingMoreHistoryBody:
      'Every edit keeps the previous version, and deleted entries wait 30 days in the recycle bin.',
    landingMoreAccessTitle: 'Accessible to everyone',
    landingMoreAccessBody: 'Works with the keyboard, screen readers, and high contrast.',
    landingMoreLanguageTitle: 'Your language, your look',
    landingMoreLanguageBody: 'English, French or Spanish, light or dark, with the font and size you like.',
    landingCtaKicker: 'Start today',
    landingCtaTitle: 'Your future self will want to read this.',
    landingCtaBody:
      'Write your first entry tonight or answer the first memoir question. It takes a minute, and it stays private.',
  },
  fr: {
    landingLookBackKicker: 'Regarder en arrière',
    landingLookBackTitle: 'Voir votre année, pas seulement vos entrées',
    landingLookBackBody:
      '« Ce jour-là » fait remonter ce que vous écriviez les années passées. Les statistiques, la courbe d’humeur et les liens entre vos tags révèlent des tendances, sans IA. Chaque année se termine par un bilan à imprimer en livret.',
    landingLookBackPoint1: 'Carte d’activité et séries d’écriture',
    landingLookBackPoint2: 'Humeur moyenne par mois et par jour de la semaine',
    landingLookBackPoint3: 'Un bilan annuel comparé à l’année précédente',
    landingLookBackVisualMood: 'Humeur cette année',
    landingLookBackVisualStreak: 'Plus longue série',
    landingLookBackVisualStreakValue: '{count} jours',
    landingLookBackVisualOnThisDay: 'Ce jour-là, en 2023',
    landingLookBackVisualMemory: 'Emménagement rue Oberkampf. Des cartons partout, une pizza par terre.',
    landingBooksKicker: 'Livres',
    landingBooksTitle: 'Du journal à un vrai livre',
    landingBooksBody:
      'Choisissez un journal, une période et les tags qui deviennent des chapitres, ou créez un album par année ou par mois. Avec l’IA, vos entrées deviennent un récit fluide à la première personne, et le mode strict n’ajoute rien qui ne vienne de vous.',
    landingBooksPoint1: 'Une couverture avec votre propre photo',
    landingBooksPoint2: 'PDF, EPUB, HTML ou Markdown',
    landingBooksPoint3: 'Une nouvelle version à chaque étape de votre histoire',
    landingBooksVisualContents: 'Sommaire',
    landingPrivacyKicker: 'Confidentialité',
    landingPrivacyTitle: 'Privé par conception, utile quand vous le demandez.',
    landingPrivacyEntriesTitle: 'Vos mots restent à vous',
    landingPrivacyEntriesBody:
      'Les entrées sont privées par défaut, et le partage est votre choix : publiez-en une dans le fil de la communauté, partagez-la avec les personnes de votre choix, ou restez hors du fil. Ajoutez un code de connexion par e-mail, gérez vos sessions actives et téléchargez toutes vos données quand vous le voulez.',
    landingPrivacyAiTitle: 'L’IA selon vos règles',
    landingPrivacyAiBody:
      'Tags automatiques, reformulation, résumés, discussion et recherche par le sens sont tous facultatifs. Utilisez votre propre clé OpenRouter, choisissez un modèle par tâche et suivez l’usage et le coût sur 30 jours.',
    landingPrivacyExportTitle: 'Partez avec tout',
    landingPrivacyExportBody:
      'Exportez en TXT, JSON, Markdown, CSV, PDF, EPUB ou HTML, ou en dossier de fichiers Markdown qui s’ouvre tel quel dans Obsidian.',
    landingImportTitle: 'Vous venez de Day One ou de Journey ?',
    landingImportBody:
      'Importez vos entrées avec leurs titres, tags, favoris et photos. Si vous importez à nouveau le même fichier, Thoughty ignore ce qui est déjà là.',
    landingMoreKicker: 'Et aussi',
    landingMoreHeading: 'Tout ce qu’il faut à un journal pour la vie.',
    landingMoreDiariesTitle: 'Un journal pour chaque part de votre vie',
    landingMoreDiariesBody: 'Des journaux séparés, chacun avec son emoji et sa couleur, ou tous réunis.',
    landingMoreSearchTitle: 'Une recherche qui vous comprend',
    landingMoreSearchBody:
      'Recherche plein texte en français, en anglais et en espagnol, avec phrases exactes, exclusions et OU, ou recherche par le sens avec l’IA.',
    landingMoreLinksTitle: 'Des entrées reliées',
    landingMoreLinksBody: 'Liez n’importe quel jour avec [[2024-01-15]] et voyez quelles entrées y renvoient.',
    landingMoreMediaTitle: 'Photos et notes vocales',
    landingMoreMediaBody: 'Joignez images, audio et PDF à une entrée, et transcrivez vos enregistrements avec l’IA.',
    landingMoreCloudTitle: 'Sauvegardes dans votre cloud',
    landingMoreCloudBody: 'Synchronisation planifiée vers Google Drive, OneDrive ou Dropbox.',
    landingMoreHistoryTitle: 'Rien de perdu par mégarde',
    landingMoreHistoryBody:
      'Chaque modification garde la version précédente, et les entrées supprimées attendent 30 jours dans la corbeille.',
    landingMoreAccessTitle: 'Accessible à tous',
    landingMoreAccessBody: 'Utilisable au clavier, avec un lecteur d’écran et en contraste élevé.',
    landingMoreLanguageTitle: 'Votre langue, votre style',
    landingMoreLanguageBody:
      'Français, anglais ou espagnol, clair ou sombre, avec la police et la taille de votre choix.',
    landingCtaKicker: 'Commencez aujourd’hui',
    landingCtaTitle: 'Dans dix ans, vous aurez plaisir à relire ces lignes.',
    landingCtaBody:
      'Écrivez votre première entrée ce soir ou répondez à la première question de vos mémoires. Cela prend une minute, et tout reste privé.',
  },
  es: {
    landingLookBackKicker: 'Mirar atrás',
    landingLookBackTitle: 'Mira tu año, no solo tus entradas',
    landingLookBackBody:
      'Un día como hoy te devuelve lo que escribiste en años anteriores. Las estadísticas, un gráfico del estado de ánimo y los vínculos entre tus etiquetas muestran patrones sin nada de IA. Cada año termina con un resumen que puedes imprimir como cuadernillo.',
    landingLookBackPoint1: 'Mapa de calor de la actividad y rachas de escritura',
    landingLookBackPoint2: 'Estado de ánimo medio por mes y por día de la semana',
    landingLookBackPoint3: 'Un resumen del año comparado con el año anterior',
    landingLookBackVisualMood: 'Estado de ánimo este año',
    landingLookBackVisualStreak: 'Racha más larga',
    landingLookBackVisualStreakValue: '{count} días',
    landingLookBackVisualOnThisDay: 'Un día como hoy en 2023',
    landingLookBackVisualMemory:
      'Nos mudamos al piso de la calle Oberkampf. Cajas por todas partes, pizza en el suelo.',
    landingBooksKicker: 'Libros',
    landingBooksTitle: 'Del diario a un libro de verdad',
    landingBooksBody:
      'Elige un diario, un periodo y las etiquetas que se convierten en capítulos, o haz un anuario por año o por mes. Con IA, las entradas se tejen en una prosa fluida en primera persona, y el modo fiel no añade nada que no esté en tus palabras.',
    landingBooksPoint1: 'Una portada con tu propia foto',
    landingBooksPoint2: 'PDF, EPUB, HTML o Markdown',
    landingBooksPoint3: 'Guarda una versión nueva a medida que crece tu historia',
    landingBooksVisualContents: 'Índice',
    landingPrivacyKicker: 'Privacidad',
    landingPrivacyTitle: 'Privado desde el diseño, útil cuando lo pides.',
    landingPrivacyEntriesTitle: 'Tus palabras siguen siendo tuyas',
    landingPrivacyEntriesBody:
      'Las entradas son privadas por defecto, y compartir es tu decisión: publica una en el feed de la comunidad, compártela con las personas que elijas o quédate fuera del feed por completo. Añade un código de inicio de sesión por correo, revisa tus sesiones activas y descarga todos tus datos cuando quieras.',
    landingPrivacyAiTitle: 'IA a tu manera',
    landingPrivacyAiBody:
      'El etiquetado, la reformulación, los resúmenes, el chat y la búsqueda por significado son todos opcionales. Usa tu propia clave de OpenRouter, elige un modelo para cada tarea y sigue el uso y el costo durante 30 días.',
    landingPrivacyExportTitle: 'Llévatelo todo',
    landingPrivacyExportBody:
      'Exporta a TXT, JSON, Markdown, CSV, PDF, EPUB o HTML, o como una carpeta de archivos Markdown que se abre tal cual en Obsidian.',
    landingImportTitle: '¿Vienes de Day One o Journey?',
    landingImportBody:
      'Trae tus entradas con sus títulos, etiquetas, favoritas y fotos. Vuelve a importar el mismo archivo y Thoughty omite lo que ya está.',
    landingMoreKicker: 'Y mucho más',
    landingMoreHeading: 'Todo lo que necesita un diario para toda la vida.',
    landingMoreDiariesTitle: 'Un diario para cada parte de la vida',
    landingMoreDiariesBody: 'Diarios separados con su propio emoji y su propio color, o léelos todos juntos.',
    landingMoreSearchTitle: 'Una búsqueda que te entiende',
    landingMoreSearchBody:
      'Búsqueda de texto completo en español, inglés y francés con frases exactas, exclusiones y OR, o búsqueda por significado con IA.',
    landingMoreLinksTitle: 'Entradas que se enlazan',
    landingMoreLinksBody: 'Enlaza a cualquier día con [[2024-01-15]] y mira qué entradas apuntan hacia él.',
    landingMoreMediaTitle: 'Fotos y notas de voz',
    landingMoreMediaBody: 'Adjunta imágenes, audio y PDF a cualquier entrada, y transcribe las grabaciones con IA.',
    landingMoreCloudTitle: 'Copias de seguridad en tu nube',
    landingMoreCloudBody: 'Sincronización programada con Google Drive, OneDrive o Dropbox.',
    landingMoreHistoryTitle: 'Nada se pierde por accidente',
    landingMoreHistoryBody:
      'Cada cambio conserva la versión anterior, y las entradas eliminadas esperan 30 días en la papelera.',
    landingMoreAccessTitle: 'Accesible para todos',
    landingMoreAccessBody: 'Funciona con el teclado, los lectores de pantalla y el alto contraste.',
    landingMoreLanguageTitle: 'Tu idioma, tu estilo',
    landingMoreLanguageBody: 'Inglés, francés o español, claro u oscuro, con la fuente y el tamaño que prefieras.',
    landingCtaKicker: 'Empieza hoy',
    landingCtaTitle: 'Tu yo del futuro querrá leer esto.',
    landingCtaBody:
      'Escribe tu primera entrada esta noche o responde la primera pregunta de las memorias. Lleva un minuto, y sigue siendo privado.',
  },
};
