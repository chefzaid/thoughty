import type { Language } from './translations';

/** The public About, Privacy Policy and Terms of Service pages. */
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
  | "termsLimitsBody";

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
    aboutMissionTitle: "Make personal writing easier to keep, revisit, and trust.",
    aboutValuePrivacyTitle: "Privacy first",
    aboutValuePrivacyBody:
      "Entries are private by default, visibility is explicit, and personal data remains downloadable.",
    aboutValueOwnershipTitle: "Ownership always",
    aboutValueOwnershipBody: "Import and export paths keep journals useful outside the app, from backups to books.",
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
    aboutMissionTitle: "Rendre l’écriture personnelle plus facile à garder, relire et faire confiance.",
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
  },
  es: {
    aboutEyebrow: "Sobre Thoughty",
    aboutTitle: "Un hogar más tranquilo para los pensamientos que vale la pena guardar.",
    aboutSubtitle:
      "Thoughty existe para las personas que quieren que la reflexión siga siendo personal, fácil de buscar y portátil, sin convertirse en otro ruidoso sistema de productividad.",
    aboutNoteLabel: "Una nota de ejemplo de Thoughty",
    aboutNoteDate: "Nota de misión",
    aboutNoteTitle: "Un diario útil debe respetar a quien escribe.",
    aboutNoteBody:
      "El producto se construye en torno a la privacidad por defecto, la propiedad clara y herramientas que ayudan después de escribir sin estorbar mientras escribes.",
    aboutStoryKicker: "La historia",
    aboutStoryTitle: "Nacido de la necesidad de que una vida se pueda buscar.",
    aboutStoryBody:
      "Thoughty empezó como un diario práctico: un lugar para escribir con sencillez, dividir la vida en diarios, importar notas antiguas, exportarlo todo y volver a encontrar ideas meses después. La aplicación mantiene ese origen tratando la portabilidad y la organización tranquila como funciones centrales, no como añadidos.",
    aboutMissionKicker: "Misión",
    aboutMissionTitle: "Hacer que la escritura personal sea más fácil de guardar, de releer y de confiar.",
    aboutValuePrivacyTitle: "La privacidad primero",
    aboutValuePrivacyBody:
      "Las entradas son privadas por defecto, la visibilidad es explícita y los datos personales se pueden descargar.",
    aboutValueOwnershipTitle: "Siempre tuyo",
    aboutValueOwnershipBody:
      "Las vías de importación y exportación hacen que los diarios sigan siendo útiles fuera de la aplicación, desde las copias de seguridad hasta los libros.",
    aboutValueCalmTitle: "Utilidad tranquila",
    aboutValueCalmBody:
      "Thoughty prefiere los flujos de trabajo centrados, la organización reutilizable y la IA solo donde ayuda a reflexionar.",
    aboutTeamKicker: "Equipo",
    aboutTeamTitle: "Pequeño, guiado por el producto y cerca de la escritura.",
    aboutTeamBody:
      "Thoughty se desarrolla como un producto independiente y centrado, con un criterio sencillo: cada nueva función debe hacer el diario más fiable, más útil o más fácil de dejar con tu trabajo intacto.",
    legalUpdatedLabel: "Última actualización: diciembre de 2026",
    privacyTitle: "Política de privacidad",
    privacySubtitle:
      "Thoughty está hecho para escribir un diario privado. Esta política explica lo que la aplicación necesita para funcionar y cómo tus datos siguen bajo tu control.",
    privacyIntroTitle: "Privado desde el diseño",
    privacyIntroBody:
      "Las entradas del diario son privadas por defecto, y compartir es tu decisión. La visibilidad pública es una elección explícita de cada entrada. Las entradas públicas que cumplan los requisitos pueden mostrarse a los usuarios con sesión iniciada en el feed de la comunidad, mientras que la moderación de la plataforma puede ocultar contenido público sin cambiar tu propiedad sobre él. Cualquiera que pueda ver tus entradas públicas puede seguirte; tus seguidores solo se te muestran como un número. Todas las cuentas comparten en el feed de la comunidad hasta que desactivas Compartir en el feed público en tu perfil: entonces tus entradas públicas pasan a ser privadas, ninguna puede hacerse pública y quedas fuera del feed, la clasificación y el karma, aunque aún puedes leer el feed y compartir con las personas que elijas. Cuando compartes un diario, las personas que invitaste y que aceptaron leen y cambian todas sus entradas, y ven quién escribió y cambió cada una; solo quien escribió una entrada decide quién más la lee, y su lugar y sus recordatorios siguen siendo suyos. Una persona que deja un diario compartido, o a la que su propietario quita, deja con el propietario las entradas que escribió en él. Una imagen o una grabación que un miembro añade a tu entrada pasa a formar parte de ella, y es tuya. La búsqueda por significado de un miembro envía tus entradas de ese diario al proveedor de IA solo a través de la clave de Thoughty, según lo permita el ajuste de IA del diario, nunca a través de una clave propia.",
    privacyDataTitle: "Datos que usamos",
    privacyDataBody:
      "Thoughty guarda tu cuenta (nombre de usuario, dirección de correo, un hash unidireccional de tu contraseña, tu foto de perfil), tus ajustes, tus diarios, tus entradas con su historial, tus etiquetas, tus estados de ánimo, los lugares que decidiste añadir, tus adjuntos, las respuestas y grabaciones de tus memorias, las personas y fechas que anotas, tus chats con la IA sobre tus entradas, las personas a las que sigues, tus comentarios, me gusta, entradas guardadas y mensajes, la actividad de tu cuenta, tus conexiones de sincronización en la nube (cifradas) y los recuentos de tu uso de la IA (nunca su texto). Un mensaje enviado desde la página de Contacto se envía por correo al equipo con tu nombre y tu dirección, y la aplicación no guarda ninguna copia.",
    privacyControlTitle: "Tus controles",
    privacyControlBody:
      "Puedes editar o eliminar entradas, descargar tus datos de usuario, incluidos tus chats con la IA sobre tus entradas, exportar diarios en formatos portátiles, cambiar la visibilidad y eliminar tu cuenta desde la aplicación. Una cuenta eliminada y todos sus datos se borran para siempre en un plazo de 30 días.",
    privacySecurityTitle: "Seguridad y proveedores",
    privacySecurityBody:
      "Thoughty se sirve solo por HTTPS. Tu contraseña, tu PIN, tus sesiones y tus tokens de acceso se guardan solo como hashes unidireccionales, y tu clave de IA personal y tus conexiones en la nube están cifradas. Tus entradas y archivos no tienen cifrado de extremo a extremo: solo tú los lees a través de Thoughty salvo que los compartas. Cuando activas el recordatorio de escritura en un dispositivo, Thoughty guarda la dirección push del dispositivo y los nombres de su navegador y su sistema hasta que quitas el dispositivo o eliminas tu cuenta. Los servicios que reciben datos se indican más arriba, en Quién recibe tus datos.",
    privacyModerationTitle: "Reportes y moderación",
    privacyModerationBody:
      "Los lectores con sesión iniciada pueden reportar una entrada compartida con ellos. Un reporte guarda el motivo, una nota opcional y quién lo envió, algo que solo ven los administradores de Thoughty; a quien escribió nunca se le dice quién la reportó. Antes de que un administrador lo lea, el título y el texto de la entrada (nunca quien la reportó, su nota ni el nombre de quien la escribió) pueden enviarse al proveedor de IA que usa el servicio, OpenRouter, para una primera valoración de su gravedad, salvo que el diario de la entrada mantenga sus entradas fuera de la IA. Después, un administrador desestima el reporte o toma medidas, y cada decisión queda registrada. La descarga de tus datos contiene los reportes sobre tus entradas y cada decisión sobre ti, y los reportes que enviaste.",
    termsTitle: "Condiciones del servicio",
    termsSubtitle:
      "Estas condiciones establecen lo básico para usar Thoughty con respeto, mantener tu cuenta segura y conservar la propiedad de lo que escribes.",
    termsUseTitle: "Uso de Thoughty",
    termsUseBody:
      "Usa Thoughty para escribir, organizar, importar, exportar y reflexionar de forma personal y lícita. Las entradas públicas pueden aparecer en el feed de la comunidad para usuarios con sesión iniciada y pueden ocultarse o retirarse cuando infrinjan las normas del servicio. No abuses de las funciones públicas, no interfieras con el servicio ni intentes acceder a otra cuenta.",
    termsAccountTitle: "Responsabilidad de la cuenta",
    termsAccountBody:
      "Eres responsable de mantener seguras tus credenciales de inicio de sesión y de la actividad que se produzca a través de tu cuenta.",
    termsContentTitle: "Tu contenido",
    termsContentBody:
      "Conservas la propiedad de tus entradas, tus adjuntos, tus exportaciones y el contenido de tu perfil. Thoughty trata ese contenido solo para hacer funcionar las funciones que usas.",
    termsLimitsTitle: "Cambios en el servicio",
    termsLimitsBody:
      "Las funciones, los límites y los planes de suscripción pueden cambiar a medida que evoluciona el producto. Los cambios importantes para los usuarios deberían reflejarse en la aplicación y en la documentación de ayuda.",
  },
};
