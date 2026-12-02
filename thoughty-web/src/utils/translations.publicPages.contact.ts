import type { Language } from './translations';

/** The public Contact, Feedback and Blog pages. */
export type PublicPagesContactTranslationKey =
  | "contactEyebrow"
  | "contactTitle"
  | "contactSubtitle"
  | "contactFormTitle"
  | "contactFormIntro"
  | "contactNameLabel"
  | "contactEmailLabel"
  | "contactMessageLabel"
  | "contactMessageHint"
  | "contactSubmit"
  | "contactSending"
  | "contactSuccess"
  | "contactSendError"
  | "contactIdeasBody"
  | "contactOpenFeedback"
  | "contactGuidesKicker"
  | "contactGuidesTitle"
  | "contactGuideStartTitle"
  | "contactGuideStartBody"
  | "contactGuideImportTitle"
  | "contactGuideImportBody"
  | "contactGuidePrivacyTitle"
  | "contactGuidePrivacyBody"
  | "contactFaqKicker"
  | "contactFaqTitle"
  | "contactFaqDataTitle"
  | "contactFaqDataBody"
  | "contactFaqAiTitle"
  | "contactFaqAiBody"
  | "contactFaqExportTitle"
  | "contactFaqExportBody"
  | "feedbackEyebrow"
  | "feedbackTitle"
  | "feedbackSubtitle"
  | "feedbackFormTitle"
  | "feedbackTitleLabel"
  | "feedbackDetailsLabel"
  | "feedbackSubmit"
  | "feedbackSuccess"
  | "feedbackBoardKicker"
  | "feedbackBoardTitle"
  | "feedbackStatusPlanned"
  | "feedbackStatusReviewing"
  | "feedbackStatusOpen"
  | "feedbackVote"
  | "feedbackVoted"
  | "feedbackVoteAria"
  | "feedbackLoading"
  | "feedbackLoadError"
  | "feedbackEmpty"
  | "feedbackSubmitError"
  | "feedbackVoteError"
  | "feedbackSignInToSubmit"
  | "feedbackSignInToVote"
  | "blogEyebrow"
  | "blogTitle"
  | "blogSubtitle"
  | "blogIndexKicker"
  | "blogIndexTitle"
  | "blogCategoryUpdate"
  | "blogCategoryTips"
  | "blogCategoryInspiration"
  | "blogUpdateTitle"
  | "blogUpdateExcerpt"
  | "blogUpdateBody"
  | "blogUpdateDate"
  | "blogTipsTitle"
  | "blogTipsExcerpt"
  | "blogTipsBody"
  | "blogTipsDate"
  | "blogInspirationTitle"
  | "blogInspirationExcerpt"
  | "blogInspirationBody"
  | "blogInspirationDate"
  | "blogRead"
  | "blogReading";

export const publicPagesContactTranslations: Record<Language, Record<PublicPagesContactTranslationKey, string>> = {
  en: {
    contactEyebrow: "Support",
    contactTitle: "Contact and support",
    contactSubtitle:
      "Send a question or report a problem, or start with the most common guides and questions for keeping your journal organized and portable.",
    contactFormTitle: "Send a message",
    contactFormIntro: "It goes by email to the Thoughty team, who reply to the address you give.",
    contactNameLabel: "Name",
    contactEmailLabel: "Email",
    contactMessageLabel: "Message",
    contactMessageHint: "10 to 5,000 characters. Leave out passwords and anything you would not put in an email.",
    contactSubmit: "Send message",
    contactSending: "Sending…",
    contactSuccess: "Thank you, your message was sent. We will reply by email.",
    contactSendError: "Your message could not be sent. Check your connection and try again.",
    contactIdeasBody: "An idea for a feature? Share it on the community board, where others can vote for it.",
    contactOpenFeedback: "Open the community board",
    contactGuidesKicker: "How to",
    contactGuidesTitle: "How to guides",
    contactGuideStartTitle: "Start a focused journal",
    contactGuideStartBody:
      "Create entries with dates, tags, templates, and privacy settings so each thought stays easy to find later.",
    contactGuideImportTitle: "Import existing notes",
    contactGuideImportBody:
      "Use the import preview to detect formats, skip duplicates, and place old journals into the right diary before saving.",
    contactGuidePrivacyTitle: "Manage privacy",
    contactGuidePrivacyBody:
      "Keep entries private by default, make public thoughts explicit, and download or delete your data from Profile.",
    contactFaqKicker: "FAQ",
    contactFaqTitle: "Frequently asked questions",
    contactFaqDataTitle: "Can I export everything?",
    contactFaqDataBody:
      "Yes. Thoughty supports journal exports, stats exports, and a full user-data download from Profile.",
    contactFaqAiTitle: "Does AI read my whole journal?",
    contactFaqAiBody:
      "AI actions are tied to the feature you choose, such as tag suggestions, rephrasing, chat, or tone analysis.",
    contactFaqExportTitle: "Which formats are available?",
    contactFaqExportBody:
      "Entries can move through TXT, JSON, Markdown, CSV, PDF, EPUB, and HTML depending on the export workflow.",
    feedbackEyebrow: "Feedback",
    feedbackTitle: "Shape what Thoughty becomes next.",
    feedbackSubtitle:
      "Share feature ideas, describe the problem behind them, and upvote requests that would make your journal more useful.",
    feedbackFormTitle: "Submit an idea",
    feedbackTitleLabel: "Idea title",
    feedbackDetailsLabel: "What would this improve?",
    feedbackSubmit: "Post idea",
    feedbackSuccess: "Your idea has been added to the community board.",
    feedbackBoardKicker: "Feature requests",
    feedbackBoardTitle: "Ideas from the community",
    feedbackStatusPlanned: "Planned",
    feedbackStatusReviewing: "Reviewing",
    feedbackStatusOpen: "Open",
    feedbackVote: "Vote",
    feedbackVoted: "Voted",
    feedbackVoteAria: "Vote for {title}",
    feedbackLoading: "Loading community ideas...",
    feedbackLoadError: "The community board could not be loaded.",
    feedbackEmpty: "No ideas yet. Be the first to submit one.",
    feedbackSubmitError: "Your idea could not be submitted. Please try again.",
    feedbackVoteError: "Your vote could not be recorded. Please try again.",
    feedbackSignInToSubmit: "Sign in to post",
    feedbackSignInToVote: "Sign in to vote for {title}",
    blogEyebrow: "Thoughty blog",
    blogTitle: "Updates, tips, and journaling inspiration.",
    blogSubtitle:
      "Read product notes, practical writing workflows, and prompts that help Thoughty stay useful after the first week.",
    blogIndexKicker: "Latest posts",
    blogIndexTitle: "From the journal desk",
    blogCategoryUpdate: "Product update",
    blogCategoryTips: "Journaling tips",
    blogCategoryInspiration: "Inspiration",
    blogUpdateTitle: "What changed in Thoughty this month",
    blogUpdateExcerpt:
      "A quick look at public pages, cleaner navigation, and the support surfaces that make the app easier to trust.",
    blogUpdateBody:
      "This month focuses on the public side of Thoughty: clearer About, Privacy, Terms, Contact, Feedback, and Blog pages so people can understand the product before creating an account.",
    blogUpdateDate: "June 2026",
    blogTipsTitle: "A simple weekly review that stays light",
    blogTipsExcerpt:
      "Use tags, favorites, and stats to review a week of writing without turning your journal into a reporting chore.",
    blogTipsBody:
      "Pick three entries from the week: one useful decision, one open question, and one moment worth remembering. Favorite them, tag the theme, then let stats show patterns only after the writing is done.",
    blogTipsDate: "Guide",
    blogInspirationTitle: "Prompts for writing when the day feels noisy",
    blogInspirationExcerpt:
      "Three quiet prompts for getting thoughts out without forcing a perfect entry or a polished conclusion.",
    blogInspirationBody:
      "Try starting with what still has your attention, what can wait until tomorrow, and what you want future-you to remember. A useful entry can be short, unfinished, and still worth keeping.",
    blogInspirationDate: "Prompt set",
    blogRead: "Read",
    blogReading: "Reading",
  },
  fr: {
    contactEyebrow: "Support",
    contactTitle: "Contact et support",
    contactSubtitle:
      "Envoyez une question ou signalez un problème, ou commencez par les guides et les questions les plus courants pour garder votre journal organisé et portable.",
    contactFormTitle: "Envoyer un message",
    contactFormIntro: "Il part par e-mail à l’équipe Thoughty, qui vous répond à l’adresse indiquée.",
    contactNameLabel: "Nom",
    contactEmailLabel: "E-mail",
    contactMessageLabel: "Message",
    contactMessageHint:
      "De 10 à 5 000 caractères. N’y mettez ni mot de passe ni rien que vous n’écririez pas dans un e-mail.",
    contactSubmit: "Envoyer le message",
    contactSending: "Envoi…",
    contactSuccess: "Merci, votre message a été envoyé. Nous vous répondrons par e-mail.",
    contactSendError: "Votre message n’a pas pu être envoyé. Vérifiez votre connexion et réessayez.",
    contactIdeasBody: "Une idée de fonctionnalité ? Partagez-la sur le tableau de la communauté, où chacun peut voter.",
    contactOpenFeedback: "Ouvrir le tableau de la communauté",
    contactGuidesKicker: "Guides",
    contactGuidesTitle: "Guides pratiques",
    contactGuideStartTitle: "Commencer un journal ciblé",
    contactGuideStartBody:
      "Créez des entrées avec dates, tags, modèles et confidentialité pour retrouver facilement chaque pensée plus tard.",
    contactGuideImportTitle: "Importer des notes existantes",
    contactGuideImportBody:
      "Utilisez l’aperçu d’import pour détecter les formats, éviter les doublons et placer les anciens journaux au bon endroit.",
    contactGuidePrivacyTitle: "Gérer la confidentialité",
    contactGuidePrivacyBody:
      "Gardez les entrées privées par défaut, rendez les pensées publiques explicitement, puis téléchargez ou supprimez vos données depuis le profil.",
    contactFaqKicker: "FAQ",
    contactFaqTitle: "Questions fréquentes",
    contactFaqDataTitle: "Puis-je tout exporter ?",
    contactFaqDataBody:
      "Oui. Thoughty prend en charge les exports de journal, les exports de statistiques et le téléchargement complet des données utilisateur depuis le profil.",
    contactFaqAiTitle: "L’IA lit-elle tout mon journal ?",
    contactFaqAiBody:
      "Les actions IA sont liées à la fonction choisie, comme les suggestions de tags, la reformulation, le chat ou l’analyse de ton.",
    contactFaqExportTitle: "Quels formats sont disponibles ?",
    contactFaqExportBody:
      "Les entrées peuvent passer par TXT, JSON, Markdown, CSV, PDF, EPUB et HTML selon le parcours d’export.",
    feedbackEyebrow: "Feedback",
    feedbackTitle: "Aidez Thoughty à évoluer.",
    feedbackSubtitle:
      "Partagez vos idées, décrivez le problème à résoudre et votez pour les demandes qui rendraient votre journal plus utile.",
    feedbackFormTitle: "Proposer une idée",
    feedbackTitleLabel: "Titre de l’idée",
    feedbackDetailsLabel: "Qu’est-ce que cela améliorerait ?",
    feedbackSubmit: "Publier l’idée",
    feedbackSuccess: "Votre idée a été ajoutée au tableau de la communauté.",
    feedbackBoardKicker: "Demandes de fonctionnalités",
    feedbackBoardTitle: "Idées de la communauté",
    feedbackStatusPlanned: "Prévu",
    feedbackStatusReviewing: "En revue",
    feedbackStatusOpen: "Ouvert",
    feedbackVote: "Voter",
    feedbackVoted: "Voté",
    feedbackVoteAria: "Voter pour {title}",
    feedbackLoading: "Chargement des idées de la communauté...",
    feedbackLoadError: "Le tableau de la communauté n'a pas pu être chargé.",
    feedbackEmpty: "Aucune idée pour le moment. Soyez la première personne à en proposer une.",
    feedbackSubmitError: "Votre idée n'a pas pu être envoyée. Veuillez réessayer.",
    feedbackVoteError: "Votre vote n'a pas pu être enregistré. Veuillez réessayer.",
    feedbackSignInToSubmit: "Se connecter pour publier",
    feedbackSignInToVote: "Se connecter pour voter pour {title}",
    blogEyebrow: "Blog Thoughty",
    blogTitle: "Actualités, conseils et inspiration pour écrire.",
    blogSubtitle:
      "Lisez des notes produit, des méthodes d’écriture pratiques et des prompts pour que Thoughty reste utile après la première semaine.",
    blogIndexKicker: "Derniers articles",
    blogIndexTitle: "Depuis le bureau du journal",
    blogCategoryUpdate: "Actualité produit",
    blogCategoryTips: "Conseils de journal",
    blogCategoryInspiration: "Inspiration",
    blogUpdateTitle: "Ce qui a changé dans Thoughty ce mois-ci",
    blogUpdateExcerpt:
      "Un aperçu des pages publiques, de la navigation plus claire et des espaces de support qui rendent l’application plus fiable.",
    blogUpdateBody:
      "Ce mois-ci se concentre sur la partie publique de Thoughty : des pages À propos, Confidentialité, Conditions, Contact, Feedback et Blog plus claires pour comprendre le produit avant de créer un compte.",
    blogUpdateDate: "Juin 2026",
    blogTipsTitle: "Une revue hebdomadaire simple et légère",
    blogTipsExcerpt:
      "Utilisez tags, favoris et statistiques pour relire une semaine sans transformer votre journal en rapport.",
    blogTipsBody:
      "Choisissez trois entrées de la semaine : une décision utile, une question ouverte et un moment à garder. Ajoutez-les aux favoris, taguez le thème, puis laissez les statistiques montrer les tendances après l’écriture.",
    blogTipsDate: "Guide",
    blogInspirationTitle: "Prompts pour écrire quand la journée est bruyante",
    blogInspirationExcerpt:
      "Trois prompts calmes pour sortir les pensées sans exiger une entrée parfaite ou une conclusion nette.",
    blogInspirationBody:
      "Commencez par ce qui occupe encore votre attention, ce qui peut attendre demain et ce que votre futur vous devrait retenir. Une entrée utile peut être courte, inachevée et quand même précieuse.",
    blogInspirationDate: "Série de prompts",
    blogRead: "Lire",
    blogReading: "En lecture",
  },
  es: {
    contactEyebrow: "Ayuda",
    contactTitle: "Contacto y ayuda",
    contactSubtitle:
      "Envía una pregunta o informa de un problema, o empieza por las guías y preguntas más habituales para mantener tu diario organizado y portátil.",
    contactFormTitle: "Enviar un mensaje",
    contactFormIntro: "Llega por correo al equipo de Thoughty, que responde a la dirección que indiques.",
    contactNameLabel: "Nombre",
    contactEmailLabel: "Correo",
    contactMessageLabel: "Mensaje",
    contactMessageHint: "De 10 a 5000 caracteres. No incluyas contraseñas ni nada que no pondrías en un correo.",
    contactSubmit: "Enviar el mensaje",
    contactSending: "Enviando…",
    contactSuccess: "Gracias, tu mensaje se envió. Te responderemos por correo.",
    contactSendError: "No se pudo enviar tu mensaje. Revisa tu conexión y vuelve a intentarlo.",
    contactIdeasBody:
      "¿Una idea para una función? Compártela en el tablón de la comunidad, donde otras personas pueden votarla.",
    contactOpenFeedback: "Abrir el tablón de la comunidad",
    contactGuidesKicker: "Cómo",
    contactGuidesTitle: "Guías prácticas",
    contactGuideStartTitle: "Empieza un diario centrado",
    contactGuideStartBody:
      "Crea entradas con fechas, etiquetas, plantillas y ajustes de privacidad para que cada pensamiento sea fácil de encontrar más tarde.",
    contactGuideImportTitle: "Importa tus notas",
    contactGuideImportBody:
      "Usa la vista previa de la importación para detectar formatos, omitir duplicados y colocar los diarios antiguos en el diario correcto antes de guardar.",
    contactGuidePrivacyTitle: "Gestiona la privacidad",
    contactGuidePrivacyBody:
      "Mantén las entradas privadas por defecto, haz explícitos los pensamientos públicos y descarga o elimina tus datos desde Perfil.",
    contactFaqKicker: "Preguntas frecuentes",
    contactFaqTitle: "Preguntas frecuentes",
    contactFaqDataTitle: "¿Puedo exportarlo todo?",
    contactFaqDataBody:
      "Sí. Thoughty permite exportar diarios y estadísticas, y descargar todos tus datos de usuario desde Perfil.",
    contactFaqAiTitle: "¿La IA lee todo mi diario?",
    contactFaqAiBody:
      "Las acciones de IA están ligadas a la función que eliges, como las sugerencias de etiquetas, la reformulación, el chat o el análisis del tono.",
    contactFaqExportTitle: "¿Qué formatos hay disponibles?",
    contactFaqExportBody:
      "Las entradas pueden pasar por TXT, JSON, Markdown, CSV, PDF, EPUB y HTML según el tipo de exportación.",
    feedbackEyebrow: "Sugerencias",
    feedbackTitle: "Decide lo que Thoughty será después.",
    feedbackSubtitle:
      "Comparte ideas de funciones, describe el problema que hay detrás y vota las propuestas que harían tu diario más útil.",
    feedbackFormTitle: "Enviar una idea",
    feedbackTitleLabel: "Título de la idea",
    feedbackDetailsLabel: "¿Qué mejoraría?",
    feedbackSubmit: "Publicar la idea",
    feedbackSuccess: "Tu idea se añadió al tablón de la comunidad.",
    feedbackBoardKicker: "Propuestas de funciones",
    feedbackBoardTitle: "Ideas de la comunidad",
    feedbackStatusPlanned: "Prevista",
    feedbackStatusReviewing: "En estudio",
    feedbackStatusOpen: "Abierta",
    feedbackVote: "Votar",
    feedbackVoted: "Votada",
    feedbackVoteAria: "Votar por {title}",
    feedbackLoading: "Cargando las ideas de la comunidad...",
    feedbackLoadError: "No se pudo cargar el tablón de la comunidad.",
    feedbackEmpty: "Todavía no hay ideas. Sé la primera persona en enviar una.",
    feedbackSubmitError: "No se pudo enviar tu idea. Vuelve a intentarlo.",
    feedbackVoteError: "No se pudo registrar tu voto. Vuelve a intentarlo.",
    feedbackSignInToSubmit: "Inicia sesión para publicar",
    feedbackSignInToVote: "Inicia sesión para votar por {title}",
    blogEyebrow: "Blog de Thoughty",
    blogTitle: "Novedades, consejos e inspiración para tu diario.",
    blogSubtitle:
      "Lee notas sobre el producto, formas prácticas de escribir e ideas que ayudan a que Thoughty siga siendo útil después de la primera semana.",
    blogIndexKicker: "Últimas publicaciones",
    blogIndexTitle: "Desde el escritorio del diario",
    blogCategoryUpdate: "Novedades del producto",
    blogCategoryTips: "Consejos para el diario",
    blogCategoryInspiration: "Inspiración",
    blogUpdateTitle: "Lo que cambió en Thoughty este mes",
    blogUpdateExcerpt:
      "Un vistazo rápido a las páginas públicas, una navegación más clara y las páginas de ayuda que hacen que la aplicación inspire más confianza.",
    blogUpdateBody:
      "Este mes se centra en la parte pública de Thoughty: páginas Acerca de, Privacidad, Condiciones, Contacto, Sugerencias y Blog más claras, para que la gente entienda el producto antes de crear una cuenta.",
    blogUpdateDate: "Junio de 2026",
    blogTipsTitle: "Un repaso semanal sencillo que sigue siendo ligero",
    blogTipsExcerpt:
      "Usa las etiquetas, las favoritas y las estadísticas para repasar una semana de escritura sin convertir tu diario en un informe pesado.",
    blogTipsBody:
      "Elige tres entradas de la semana: una decisión útil, una pregunta abierta y un momento que vale la pena recordar. Márcalas como favoritas, etiqueta el tema y deja que las estadísticas muestren patrones solo cuando hayas terminado de escribir.",
    blogTipsDate: "Guía",
    blogInspirationTitle: "Ideas para escribir cuando el día se siente ruidoso",
    blogInspirationExcerpt:
      "Tres preguntas tranquilas para sacar los pensamientos sin forzar una entrada perfecta ni una conclusión pulida.",
    blogInspirationBody:
      "Prueba a empezar por lo que todavía ocupa tu atención, lo que puede esperar a mañana y lo que quieres que tu yo del futuro recuerde. Una entrada útil puede ser corta, estar sin terminar y aun así valer la pena.",
    blogInspirationDate: "Serie de preguntas",
    blogRead: "Leer",
    blogReading: "Leyendo",
  },
};
