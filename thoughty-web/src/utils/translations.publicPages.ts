import type { Language } from './translations';

/** The public About, Privacy, Terms, Contact, Feedback and Blog pages. */
export type PublicPagesTranslationKey =
  | "aboutEyebrow"
  | "aboutTitle"
  | "aboutSubtitle"
  | "aboutNoteLabel"
  | "aboutNoteDate"
  | "aboutNoteTitle"
  | "aboutNoteBody"
  | "aboutStoryKicker"
  | "aboutStoryTitle"
  | "aboutStoryBody"
  | "aboutMissionKicker"
  | "aboutMissionTitle"
  | "aboutValuePrivacyTitle"
  | "aboutValuePrivacyBody"
  | "aboutValueOwnershipTitle"
  | "aboutValueOwnershipBody"
  | "aboutValueCalmTitle"
  | "aboutValueCalmBody"
  | "aboutTeamKicker"
  | "aboutTeamTitle"
  | "aboutTeamBody"
  | "legalUpdatedLabel"
  | "privacyTitle"
  | "privacySubtitle"
  | "privacyIntroTitle"
  | "privacyIntroBody"
  | "privacyDataTitle"
  | "privacyDataBody"
  | "privacyControlTitle"
  | "privacyControlBody"
  | "privacySecurityTitle"
  | "privacySecurityBody"
  | "privacyModerationTitle"
  | "privacyModerationBody"
  | "termsTitle"
  | "termsSubtitle"
  | "termsUseTitle"
  | "termsUseBody"
  | "termsAccountTitle"
  | "termsAccountBody"
  | "termsContentTitle"
  | "termsContentBody"
  | "termsLimitsTitle"
  | "termsLimitsBody"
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

export const publicPagesTranslations: Record<Language, Record<PublicPagesTranslationKey, string>> = {
  en: {
    aboutEyebrow: "About Thoughty",
    aboutTitle: "A quieter home for the thoughts worth keeping.",
    aboutSubtitle:
      "Thoughty exists for people who want reflection to stay personal, searchable, and portable without becoming another noisy productivity system.",
    aboutNoteLabel: "A sample Thoughty note",
    aboutNoteDate: "Mission note",
    aboutNoteTitle: "Useful journaling should respect the writer.",
    aboutNoteBody:
      "The product is shaped around private defaults, clear ownership, and tools that help after the writing without getting in the way during it.",
    aboutStoryKicker: "The story",
    aboutStoryTitle: "Built from the need to keep a life searchable.",
    aboutStoryBody:
      "Thoughty began as a practical journal: a place to write plainly, split life into diaries, import old notes, export everything, and find ideas again months later. The app keeps that origin close by treating portability and calm organization as core features, not add-ons.",
    aboutMissionKicker: "Mission",
    aboutMissionTitle:
      "Make personal writing easier to keep, revisit, and trust.",
    aboutValuePrivacyTitle: "Privacy first",
    aboutValuePrivacyBody:
      "Entries are private by default, visibility is explicit, and personal data remains downloadable.",
    aboutValueOwnershipTitle: "Ownership always",
    aboutValueOwnershipBody:
      "Import and export paths keep journals useful outside the app, from backups to books.",
    aboutValueCalmTitle: "Calm utility",
    aboutValueCalmBody:
      "Thoughty favors focused workflows, reusable organization, and AI only where it helps reflection.",
    aboutTeamKicker: "Team",
    aboutTeamTitle: "Small, product-led, and close to the writing.",
    aboutTeamBody:
      "Thoughty is developed as a focused independent product with a simple standard: every new feature should make the journal more trustworthy, more useful, or easier to leave with your work intact.",
    legalUpdatedLabel: "Last updated December 2026",
    privacyTitle: "Privacy Policy",
    privacySubtitle:
      "Thoughty is built for private journaling. This policy explains what the app needs to run and how your data stays under your control.",
    privacyIntroTitle: "Private by design",
    privacyIntroBody:
      "Journal entries are private by default, and sharing is your choice. Public visibility is an explicit entry-level choice. Eligible public entries can appear to signed-in users in the community feed, while platform moderation can hide public content without changing your ownership. Anyone who can see your public entries can follow you; followers are only shown to you as a count. Every account shares in the community feed until you turn off Share in the public feed in your profile: your public entries then become private, none can be made public, and you are left out of the feed, the leaderboard and karma, while you can still read the feed and share with people you choose. When you share a diary, the writers you invited and who accepted read and change every entry in it, and see who wrote and changed each one; only an entry's writer decides who else reads it, and its place and reminders stay theirs. A writer who leaves a shared diary, or whom its owner removes, leaves the entries they wrote there with its owner. A picture or recording a member adds to your entry becomes part of it, and yours. A member's search by meaning sends your entries in that diary to the AI provider only through Thoughty's own key, as the diary's AI setting allows, never through a key of their own.",
    privacyDataTitle: "Data we use",
    privacyDataBody:
      "Thoughty stores your account (username, email address, a one-way hash of your password, your profile picture), your settings, diaries, entries with their history, tags, moods, places you chose to add, attachments, memoir answers and recordings, the people and dates you note, your chats with the AI about your entries, the people you follow, your comments, likes, saved entries and messages, your account activity, your cloud sync connections (encrypted), and counts of your AI use (never its text). A message sent from the Contact page is emailed to the team with your name and address, and the app keeps no copy.",
    privacyControlTitle: "Your controls",
    privacyControlBody:
      "You can edit or delete entries, download your user data, your AI chats about your entries included, export journals in portable formats, change visibility, and delete your account from the app. A deleted account and all its data are permanently removed within 30 days.",
    privacySecurityTitle: "Security and providers",
    privacySecurityBody:
      "Thoughty is served over HTTPS only. Your password, your PIN, your sessions and your access tokens are kept only as one-way hashes, and your personal AI key and cloud connections are encrypted. Your entries and files are not end-to-end encrypted: only you read them through Thoughty unless you share them. When you turn on the writing reminder on a device, Thoughty keeps the device's push address and its browser and system names until you remove the device or delete your account. The services that receive data are listed above, under Who receives your data.",
    privacyModerationTitle: "Reports and moderation",
    privacyModerationBody:
      "Signed-in readers can report an entry shared with them. A report keeps the reason, an optional note and who sent it, which only Thoughty's admins see; the writer is never told who reported. Before an admin reads it, the entry's title and text (never the reporter, their note or the writer's name) may go to the AI provider the service uses, OpenRouter, for a first severity reading, unless the entry's diary keeps its entries from AI. An admin then dismisses the report or acts on it, and every decision is logged. Your data download holds the reports about your entries and every decision about you, and the reports you sent.",
    termsTitle: "Terms of Service",
    termsSubtitle:
      "These terms set the basic expectations for using Thoughty respectfully, keeping your account secure, and retaining ownership of your writing.",
    termsUseTitle: "Using Thoughty",
    termsUseBody:
      "Use Thoughty for lawful personal writing, organization, import, export, and reflection. Public entries may appear in the signed-in community feed and may be hidden or removed when they violate service rules. Do not abuse public features, interfere with the service, or try to access another account.",
    termsAccountTitle: "Account responsibility",
    termsAccountBody:
      "You are responsible for keeping your login credentials secure and for the activity that happens through your account.",
    termsContentTitle: "Your content",
    termsContentBody:
      "You keep ownership of your entries, attachments, exports, and profile content. Thoughty processes that content only to operate the features you use.",
    termsLimitsTitle: "Service changes",
    termsLimitsBody:
      "Features, limits, and subscription plans may change as the product evolves. Important user-facing changes should be reflected in the app and supporting documentation.",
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
    aboutEyebrow: "À propos de Thoughty",
    aboutTitle: "Un lieu plus calme pour les pensées qui méritent de rester.",
    aboutSubtitle:
      "Thoughty s’adresse aux personnes qui veulent une réflexion personnelle, retrouvable et portable sans ajouter un système de productivité bruyant.",
    aboutNoteLabel: "Exemple de note Thoughty",
    aboutNoteDate: "Note de mission",
    aboutNoteTitle: "Un bon journal respecte la personne qui écrit.",
    aboutNoteBody:
      "Le produit est construit autour du privé par défaut, de la propriété claire des données et d’outils utiles après l’écriture, sans gêner le moment d’écrire.",
    aboutStoryKicker: "L’histoire",
    aboutStoryTitle: "Né du besoin de garder une vie retrouvable.",
    aboutStoryBody:
      "Thoughty a commencé comme un journal pratique : écrire simplement, séparer les sujets par journaux, importer d’anciennes notes, tout exporter et retrouver des idées plusieurs mois plus tard. L’application garde cette origine en traitant la portabilité et l’organisation calme comme des bases, pas comme des options.",
    aboutMissionKicker: "Mission",
    aboutMissionTitle:
      "Rendre l’écriture personnelle plus facile à garder, relire et faire confiance.",
    aboutValuePrivacyTitle: "Confidentialité d’abord",
    aboutValuePrivacyBody:
      "Les entrées sont privées par défaut, la visibilité est explicite et les données personnelles restent téléchargeables.",
    aboutValueOwnershipTitle: "Propriété toujours",
    aboutValueOwnershipBody:
      "Les imports et exports gardent les journaux utiles hors de l’application, des sauvegardes aux livres.",
    aboutValueCalmTitle: "Utilité calme",
    aboutValueCalmBody:
      "Thoughty privilégie les usages concentrés, l’organisation réutilisable et l’IA seulement quand elle aide la réflexion.",
    aboutTeamKicker: "Équipe",
    aboutTeamTitle: "Petite, orientée produit, proche de l’écriture.",
    aboutTeamBody:
      "Thoughty est développé comme un produit indépendant et ciblé avec une règle simple : chaque nouveauté doit rendre le journal plus fiable, plus utile ou plus facile à quitter avec votre travail intact.",
    legalUpdatedLabel: "Dernière mise à jour décembre 2026",
    privacyTitle: "Politique de confidentialité",
    privacySubtitle:
      "Thoughty est conçu pour un journal privé. Cette politique explique ce dont l’application a besoin pour fonctionner et comment vos données restent sous votre contrôle.",
    privacyIntroTitle: "Privé par conception",
    privacyIntroBody:
      "Les entrées du journal sont privées par défaut, et le partage est votre choix. La visibilité publique est un choix explicite pour chaque entrée. Les entrées publiques éligibles peuvent apparaître aux utilisateurs connectés dans le fil de la communauté, tandis que la modération peut masquer un contenu public sans changer votre propriété. Toute personne qui voit vos entrées publiques peut vous suivre ; vos abonnés ne vous sont présentés que sous forme de nombre. Chaque compte partage dans le fil de la communauté tant que vous ne désactivez pas Partager dans le fil public dans votre profil : vos entrées publiques deviennent alors privées, aucune ne peut plus devenir publique, et vous n’apparaissez plus dans le fil, le classement ni le karma, tout en pouvant lire le fil et partager avec les personnes de votre choix. Quand vous partagez un journal, les auteurs que vous avez invités et qui ont accepté lisent et modifient chacune de ses entrées, et voient qui a écrit et modifié chacune ; seul l’auteur d’une entrée décide qui d’autre la lit, et son lieu et ses rappels restent les siens. Un auteur qui quitte un journal partagé, ou que son propriétaire retire, y laisse les entrées qu’il a écrites, à son propriétaire. Une photo ou un enregistrement qu’un membre ajoute à votre entrée en fait partie, et vous appartient. La recherche par sens d’un membre n’envoie vos entrées de ce journal au fournisseur d’IA qu’avec la clé de Thoughty, selon le réglage d’IA du journal, jamais avec sa propre clé.",
    privacyDataTitle: "Données utilisées",
    privacyDataBody:
      "Thoughty stocke votre compte (nom d’utilisateur, adresse e-mail, empreinte à sens unique de votre mot de passe, photo de profil), vos réglages, journaux, entrées avec leur historique, tags, humeurs, lieux que vous avez choisi d’ajouter, pièces jointes, réponses et enregistrements des mémoires, les personnes et dates que vous notez, vos discussions avec l’IA sur vos entrées, les personnes que vous suivez, vos commentaires, j’aime, entrées enregistrées et messages, l’activité de votre compte, vos connexions de synchronisation cloud (chiffrées) et le décompte de votre usage de l’IA (jamais son texte). Un message envoyé depuis la page Contact part par e-mail à l’équipe avec votre nom et votre adresse, et l’application n’en garde aucune copie.",
    privacyControlTitle: "Vos contrôles",
    privacyControlBody:
      "Vous pouvez modifier ou supprimer des entrées, télécharger vos données, vos discussions avec l’IA sur vos entrées comprises, exporter vos journaux dans des formats portables, changer la visibilité et supprimer votre compte. Un compte supprimé et toutes ses données sont effacés définitivement sous 30 jours.",
    privacySecurityTitle: "Sécurité et fournisseurs",
    privacySecurityBody:
      "Thoughty n’est servi qu’en HTTPS. Votre mot de passe, votre code PIN, vos sessions et vos jetons d’accès ne sont gardés que sous forme d’empreintes à sens unique, et votre clé d’IA personnelle et vos connexions cloud sont chiffrées. Vos entrées et vos fichiers ne sont pas chiffrés de bout en bout : vous seul les lisez dans Thoughty, sauf si vous les partagez. Quand vous activez le rappel d’écriture sur un appareil, Thoughty garde l’adresse de notification de l’appareil et les noms de son navigateur et de son système jusqu’à ce que vous retiriez l’appareil ou supprimiez votre compte. Les services qui reçoivent des données sont listés plus haut, sous Qui reçoit vos données.",
    privacyModerationTitle: "Signalements et modération",
    privacyModerationBody:
      "Les lecteurs connectés peuvent signaler une entrée partagée avec eux. Un signalement conserve la raison, une note facultative et son auteur, que seuls les administrateurs de Thoughty voient ; l’auteur de l’entrée ne sait jamais qui l’a signalée. Avant qu’un administrateur le lise, le titre et le texte de l’entrée (jamais l’auteur du signalement, sa note ni le nom de l’auteur de l’entrée) peuvent être envoyés au fournisseur d’IA du service, OpenRouter, pour une première évaluation de la gravité, sauf si le journal de l’entrée la tient à l’écart de l’IA. Un administrateur classe ensuite le signalement ou y donne suite, et chaque décision est consignée. Le téléchargement de vos données contient les signalements de vos entrées, chaque décision vous concernant et les signalements que vous avez envoyés.",
    termsTitle: "Conditions d'utilisation",
    termsSubtitle:
      "Ces conditions posent les attentes de base pour utiliser Thoughty avec respect, sécuriser votre compte et conserver la propriété de vos écrits.",
    termsUseTitle: "Utiliser Thoughty",
    termsUseBody:
      "Utilisez Thoughty pour une écriture personnelle licite, l’organisation, l’import, l’export et la réflexion. Les entrées publiques peuvent apparaître dans le fil de la communauté connecté et être masquées ou supprimées en cas de violation des règles du service. N’abusez pas des fonctions publiques, ne perturbez pas le service et ne tentez pas d’accéder à un autre compte.",
    termsAccountTitle: "Responsabilité du compte",
    termsAccountBody:
      "Vous êtes responsable de la sécurité de vos identifiants et de l’activité réalisée depuis votre compte.",
    termsContentTitle: "Votre contenu",
    termsContentBody:
      "Vous conservez la propriété de vos entrées, pièces jointes, exports et contenus de profil. Thoughty traite ce contenu uniquement pour faire fonctionner les fonctions utilisées.",
    termsLimitsTitle: "Évolution du service",
    termsLimitsBody:
      "Les fonctionnalités, limites et abonnements peuvent évoluer avec le produit. Les changements importants pour les utilisateurs doivent apparaître dans l’application et la documentation.",
    contactEyebrow: "Support",
    contactTitle: "Contact et support",
    contactSubtitle:
      "Envoyez une question ou signalez un problème, ou commencez par les guides et les questions les plus courants pour garder votre journal organisé et portable.",
    contactFormTitle: "Envoyer un message",
    contactFormIntro: "Il part par e-mail à l’équipe Thoughty, qui vous répond à l’adresse indiquée.",
    contactNameLabel: "Nom",
    contactEmailLabel: "E-mail",
    contactMessageLabel: "Message",
    contactMessageHint: "De 10 à 5 000 caractères. N’y mettez ni mot de passe ni rien que vous n’écririez pas dans un e-mail.",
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
    feedbackEmpty:
      "Aucune idée pour le moment. Soyez la première personne à en proposer une.",
    feedbackSubmitError:
      "Votre idée n'a pas pu être envoyée. Veuillez réessayer.",
    feedbackVoteError:
      "Votre vote n'a pas pu être enregistré. Veuillez réessayer.",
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
};
