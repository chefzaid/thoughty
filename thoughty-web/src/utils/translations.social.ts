import type { Language } from './translations';

/** The public feed, follows, comments, likes, the leaderboard, achievements and badges. */
export type SocialTranslationKey =
  | "feed"
  | "feedScope"
  | "feedCommunity"
  | "feedMine"
  | "feedEmptyCommunity"
  | "feedEmptyMine"
  | "feedLoadError"
  | "feedCount_one"
  | "feedCount_other"
  | "feedEnd"
  | "feedFollowing"
  | "feedEmptyFollowing"
  | "followAuthor"
  | "followingAuthor"
  | "followingListTitle"
  | "followingCount"
  | "followersCount"
  | "followingListEmpty"
  | "followsLoadError"
  | "unfollowAuthor"
  | "followUpdateError"
  | "commentsCount"
  | "commentsEmpty"
  | "commentsLoadError"
  | "writeComment"
  | "postComment"
  | "deleteComment"
  | "deleteCommentBy"
  | "deleteCommentConfirm"
  | "commentPostError"
  | "commentDeleteError"
  | "likes"
  | "likesCount"
  | "likeEntryBy"
  | "listenEntryBy"
  | "likeCommentBy"
  | "likeUpdateError"
  | "leaderboard"
  | "leaderboardPeriod"
  | "leaderboardWeek"
  | "leaderboardMonth"
  | "leaderboardYear"
  | "leaderboardAllTime"
  | "leaderboardNote"
  | "leaderboardLoadError"
  | "leaderboardEmpty"
  | "leaderboardMostActive"
  | "leaderboardMostLiked"
  | "leaderboardMostCommented"
  | "leaderboardPublicEntries"
  | "backToFeed"
  | "achievements"
  | "achievementsLoadError"
  | "karma"
  | "karmaExplanation"
  | "badgeEarned"
  | "badgeProgress"
  | "achievementStatLikesReceived"
  | "achievementStatCommentsReceived"
  | "achievementStatFollowers"
  | "achievementStatPublicEntries"
  | "achievementStatLongestStreak"
  | "badgeFirstPublicEntry"
  | "badgeFirstPublicEntryDescription"
  | "badgeStoryteller"
  | "badgeStorytellerDescription"
  | "badgeHundredEntries"
  | "badgeHundredEntriesDescription"
  | "badgeWeekStreak"
  | "badgeWeekStreakDescription"
  | "badgeMonthStreak"
  | "badgeMonthStreakDescription"
  | "badgeWellLiked"
  | "badgeWellLikedDescription"
  | "badgeBeloved"
  | "badgeBelovedDescription"
  | "badgeConversationStarter"
  | "badgeConversationStarterDescription"
  | "badgeCommunityVoice"
  | "badgeCommunityVoiceDescription"
  | "badgeConnector"
  | "badgeConnectorDescription";

export const socialTranslations: Record<Language, Record<SocialTranslationKey, string>> = {
  en: {
    feed: "Feed",
    feedScope: "Feed view",
    feedCommunity: "Community",
    feedMine: "My public entries",
    feedEmptyCommunity: "No public entries from the community yet.",
    feedEmptyMine: "You do not have any public entries yet.",
    feedLoadError: "The public feed could not be loaded.",
    feedCount_one: "Showing {count} of {total}",
    feedCount_other: "Showing {count} of {total}",
    feedEnd: "You are all caught up.",
    feedFollowing: "Following",
    feedEmptyFollowing: "No public entries from people or topics you follow yet. Follow writers from the Community feed, or open a tag and follow its topic, to see them here.",
    followAuthor: "Follow",
    followingAuthor: "Following",
    followingListTitle: "People you follow",
    followingCount: "Following: {count}",
    followersCount: "Followers: {count}",
    followingListEmpty: "You are not following anyone yet.",
    followsLoadError: "The people you follow could not be loaded.",
    unfollowAuthor: "Unfollow {username}",
    followUpdateError: "The follow could not be updated. Please try again.",
    commentsCount: "Comments ({count})",
    commentsEmpty: "No comments yet. Start the conversation.",
    commentsLoadError: "The comments could not be loaded.",
    writeComment: "Write a comment",
    postComment: "Post",
    deleteComment: "Delete comment",
    deleteCommentBy: "Delete the comment by {username}",
    deleteCommentConfirm: "This comment will be removed for everyone. This cannot be undone.",
    commentPostError: "The comment could not be posted. Please try again.",
    commentDeleteError: "The comment could not be deleted. Please try again.",
    likes: "Likes",
    likesCount: "Likes: {count}",
    likeEntryBy: "Like the entry by {username}",
    listenEntryBy: "Listen to the entry by {username}",
    likeCommentBy: "Like the comment by {username}",
    likeUpdateError: "The like could not be updated.",
    leaderboard: "Leaderboard",
    leaderboardPeriod: "Leaderboard period",
    leaderboardWeek: "This week",
    leaderboardMonth: "This month",
    leaderboardYear: "This year",
    leaderboardAllTime: "All time",
    leaderboardNote: "Only public entries shown in the feed count. Likes and comments from authors on their own entries are not counted.",
    leaderboardLoadError: "The leaderboard could not be loaded.",
    leaderboardEmpty: "Nothing to rank for this period yet.",
    leaderboardMostActive: "Most active writers",
    leaderboardMostLiked: "Most liked entries",
    leaderboardMostCommented: "Most commented entries",
    leaderboardPublicEntries: "Public entries: {count}",
    backToFeed: "Back to the feed",
    achievements: "Achievements",
    achievementsLoadError: "Your achievements could not be loaded.",
    karma: "Karma",
    karmaExplanation: "Karma adds up the likes and comments other people gave your public entries and comments, plus your followers. Journaling badges use your private entries too, and only you can see this section.",
    badgeEarned: "Earned",
    badgeProgress: "Progress: {progress} of {threshold}",
    achievementStatLikesReceived: "Likes received",
    achievementStatCommentsReceived: "Comments received",
    achievementStatFollowers: "Followers",
    achievementStatPublicEntries: "Public entries",
    achievementStatLongestStreak: "Longest streak (days)",
    badgeFirstPublicEntry: "First public thought",
    badgeFirstPublicEntryDescription: "Share an entry in the public feed.",
    badgeStoryteller: "Storyteller",
    badgeStorytellerDescription: "Have {count} entries in the public feed.",
    badgeHundredEntries: "Dedicated journaler",
    badgeHundredEntriesDescription: "Write {count} journal entries.",
    badgeWeekStreak: "Week-long streak",
    badgeWeekStreakDescription: "Write on {count} days in a row.",
    badgeMonthStreak: "Month-long streak",
    badgeMonthStreakDescription: "Write on {count} days in a row.",
    badgeWellLiked: "Well liked",
    badgeWellLikedDescription: "Receive {count} likes.",
    badgeBeloved: "Beloved",
    badgeBelovedDescription: "Receive {count} likes.",
    badgeConversationStarter: "Conversation starter",
    badgeConversationStarterDescription: "Receive {count} comments from others.",
    badgeCommunityVoice: "Community voice",
    badgeCommunityVoiceDescription: "Write {count} comments.",
    badgeConnector: "Connector",
    badgeConnectorDescription: "Be followed by {count} people.",
  },
  fr: {
    feed: "Fil public",
    feedScope: "Vue du fil public",
    feedCommunity: "Communauté",
    feedMine: "Mes entrées publiques",
    feedEmptyCommunity: "Aucune entrée publique de la communauté pour le moment.",
    feedEmptyMine: "Vous n'avez pas encore d'entrée publique.",
    feedLoadError: "Le fil public n'a pas pu être chargé.",
    feedCount_one: "{count} entrée affichée sur {total}",
    feedCount_other: "{count} entrées affichées sur {total}",
    feedEnd: "Vous êtes à jour.",
    feedFollowing: "Abonnements",
    feedEmptyFollowing: "Aucune entrée publique des personnes ou des sujets que vous suivez pour le moment. Suivez des auteurs depuis le fil Communauté, ou ouvrez un tag et suivez son sujet, pour les voir ici.",
    followAuthor: "Suivre",
    followingAuthor: "Abonné",
    followingListTitle: "Personnes que vous suivez",
    followingCount: "Abonnements : {count}",
    followersCount: "Abonnés : {count}",
    followingListEmpty: "Vous ne suivez personne pour le moment.",
    followsLoadError: "Les personnes que vous suivez n'ont pas pu être chargées.",
    unfollowAuthor: "Ne plus suivre {username}",
    followUpdateError: "L'abonnement n'a pas pu être mis à jour. Veuillez réessayer.",
    commentsCount: "Commentaires ({count})",
    commentsEmpty: "Aucun commentaire pour le moment. Lancez la conversation.",
    commentsLoadError: "Les commentaires n'ont pas pu être chargés.",
    writeComment: "Écrire un commentaire",
    postComment: "Publier",
    deleteComment: "Supprimer le commentaire",
    deleteCommentBy: "Supprimer le commentaire de {username}",
    deleteCommentConfirm: "Ce commentaire sera supprimé pour tout le monde. Cette action est irréversible.",
    commentPostError: "Le commentaire n'a pas pu être publié. Veuillez réessayer.",
    commentDeleteError: "Le commentaire n'a pas pu être supprimé. Veuillez réessayer.",
    likes: "J'aime",
    likesCount: "J'aime : {count}",
    likeEntryBy: "Aimer l'entrée de {username}",
    listenEntryBy: "Écouter l'entrée de {username}",
    likeCommentBy: "Aimer le commentaire de {username}",
    likeUpdateError: "Le j'aime n'a pas pu être mis à jour.",
    leaderboard: "Classement",
    leaderboardPeriod: "Période du classement",
    leaderboardWeek: "Cette semaine",
    leaderboardMonth: "Ce mois-ci",
    leaderboardYear: "Cette année",
    leaderboardAllTime: "Depuis toujours",
    leaderboardNote: "Seules les entrées publiques visibles dans le fil comptent. Les j'aime et commentaires des auteurs sur leurs propres entrées ne sont pas comptés.",
    leaderboardLoadError: "Le classement n'a pas pu être chargé.",
    leaderboardEmpty: "Rien à classer pour cette période.",
    leaderboardMostActive: "Auteurs les plus actifs",
    leaderboardMostLiked: "Entrées les plus aimées",
    leaderboardMostCommented: "Entrées les plus commentées",
    leaderboardPublicEntries: "Entrées publiques : {count}",
    backToFeed: "Retour au fil",
    achievements: "Succès",
    achievementsLoadError: "Vos succès n'ont pas pu être chargés.",
    karma: "Karma",
    karmaExplanation: "Le karma additionne les j'aime et commentaires que d'autres personnes ont laissés sur vos entrées et commentaires publics, ainsi que vos abonnés. Les badges d'écriture utilisent aussi vos entrées privées, et cette section n'est visible que par vous.",
    badgeEarned: "Obtenu",
    badgeProgress: "Progression : {progress} sur {threshold}",
    achievementStatLikesReceived: "J'aime reçus",
    achievementStatCommentsReceived: "Commentaires reçus",
    achievementStatFollowers: "Abonnés",
    achievementStatPublicEntries: "Entrées publiques",
    achievementStatLongestStreak: "Plus longue série (jours)",
    badgeFirstPublicEntry: "Première pensée publique",
    badgeFirstPublicEntryDescription: "Partagez une entrée dans le fil public.",
    badgeStoryteller: "Récits partagés",
    badgeStorytellerDescription: "Ayez {count} entrées dans le fil public.",
    badgeHundredEntries: "Plume assidue",
    badgeHundredEntriesDescription: "Écrivez {count} entrées de journal.",
    badgeWeekStreak: "Une semaine d'affilée",
    badgeWeekStreakDescription: "Écrivez {count} jours de suite.",
    badgeMonthStreak: "Un mois d'affilée",
    badgeMonthStreakDescription: "Écrivez {count} jours de suite.",
    badgeWellLiked: "Pensées appréciées",
    badgeWellLikedDescription: "Recevez {count} j'aime.",
    badgeBeloved: "Pensées adorées",
    badgeBelovedDescription: "Recevez {count} j'aime.",
    badgeConversationStarter: "Source de conversations",
    badgeConversationStarterDescription: "Recevez {count} commentaires d'autres personnes.",
    badgeCommunityVoice: "Voix de la communauté",
    badgeCommunityVoiceDescription: "Écrivez {count} commentaires.",
    badgeConnector: "Esprit fédérateur",
    badgeConnectorDescription: "Ayez {count} abonnés.",
  },
  es: {
    feed: "Feed",
    feedScope: "Vista del feed",
    feedCommunity: "Comunidad",
    feedMine: "Mis entradas públicas",
    feedEmptyCommunity: "Todavía no hay entradas públicas de la comunidad.",
    feedEmptyMine: "Todavía no tienes entradas públicas.",
    feedLoadError: "No se pudo cargar el feed público.",
    feedCount_one: "Mostrando {count} de {total}",
    feedCount_other: "Mostrando {count} de {total}",
    feedEnd: "Ya estás al día.",
    feedFollowing: "Siguiendo",
    feedEmptyFollowing:
      "Todavía no hay entradas públicas de las personas o los temas que sigues. Sigue a escritores desde el feed Comunidad, o abre una etiqueta y sigue su tema, para verlas aquí.",
    followAuthor: "Seguir",
    followingAuthor: "Siguiendo",
    followingListTitle: "Personas a las que sigues",
    followingCount: "Siguiendo: {count}",
    followersCount: "Seguidores: {count}",
    followingListEmpty: "Todavía no sigues a nadie.",
    followsLoadError: "No se pudieron cargar las personas a las que sigues.",
    unfollowAuthor: "Dejar de seguir a {username}",
    followUpdateError: "No se pudo actualizar el seguimiento. Vuelve a intentarlo.",
    commentsCount: "Comentarios ({count})",
    commentsEmpty: "Todavía no hay comentarios. Empieza la conversación.",
    commentsLoadError: "No se pudieron cargar los comentarios.",
    writeComment: "Escribe un comentario",
    postComment: "Publicar",
    deleteComment: "Eliminar el comentario",
    deleteCommentBy: "Eliminar el comentario de {username}",
    deleteCommentConfirm: "Este comentario se quitará para todos. No se puede deshacer.",
    commentPostError: "No se pudo publicar el comentario. Vuelve a intentarlo.",
    commentDeleteError: "No se pudo eliminar el comentario. Vuelve a intentarlo.",
    likes: "Me gusta",
    likesCount: "Me gusta: {count}",
    likeEntryBy: "Me gusta la entrada de {username}",
    listenEntryBy: "Escuchar la entrada de {username}",
    likeCommentBy: "Me gusta el comentario de {username}",
    likeUpdateError: "No se pudo actualizar el me gusta.",
    leaderboard: "Clasificación",
    leaderboardPeriod: "Periodo de la clasificación",
    leaderboardWeek: "Esta semana",
    leaderboardMonth: "Este mes",
    leaderboardYear: "Este año",
    leaderboardAllTime: "Desde siempre",
    leaderboardNote:
      "Solo cuentan las entradas públicas que se muestran en el feed. No se cuentan los me gusta ni los comentarios de los autores en sus propias entradas.",
    leaderboardLoadError: "No se pudo cargar la clasificación.",
    leaderboardEmpty: "Todavía no hay nada que clasificar en este periodo.",
    leaderboardMostActive: "Escritores más activos",
    leaderboardMostLiked: "Entradas con más me gusta",
    leaderboardMostCommented: "Entradas más comentadas",
    leaderboardPublicEntries: "Entradas públicas: {count}",
    backToFeed: "Volver al feed",
    achievements: "Logros",
    achievementsLoadError: "No se pudieron cargar tus logros.",
    karma: "Karma",
    karmaExplanation:
      "El karma suma los me gusta y los comentarios que otras personas dieron a tus entradas públicas y a tus comentarios, más tus seguidores. Las insignias del diario también usan tus entradas privadas, y solo tú puedes ver esta sección.",
    badgeEarned: "Conseguida",
    badgeProgress: "Progreso: {progress} de {threshold}",
    achievementStatLikesReceived: "Me gusta recibidos",
    achievementStatCommentsReceived: "Comentarios recibidos",
    achievementStatFollowers: "Seguidores",
    achievementStatPublicEntries: "Entradas públicas",
    achievementStatLongestStreak: "Racha más larga (días)",
    badgeFirstPublicEntry: "Primer pensamiento público",
    badgeFirstPublicEntryDescription: "Comparte una entrada en el feed público.",
    badgeStoryteller: "Narrador",
    badgeStorytellerDescription: "Ten {count} entradas en el feed público.",
    badgeHundredEntries: "Escritura constante",
    badgeHundredEntriesDescription: "Escribe {count} entradas en el diario.",
    badgeWeekStreak: "Racha de una semana",
    badgeWeekStreakDescription: "Escribe {count} días seguidos.",
    badgeMonthStreak: "Racha de un mes",
    badgeMonthStreakDescription: "Escribe {count} días seguidos.",
    badgeWellLiked: "Muy apreciado",
    badgeWellLikedDescription: "Recibe {count} me gusta.",
    badgeBeloved: "Muy querido",
    badgeBelovedDescription: "Recibe {count} me gusta.",
    badgeConversationStarter: "Inicia conversaciones",
    badgeConversationStarterDescription: "Recibe {count} comentarios de otras personas.",
    badgeCommunityVoice: "Voz de la comunidad",
    badgeCommunityVoiceDescription: "Escribe {count} comentarios.",
    badgeConnector: "Conector",
    badgeConnectorDescription: "Ten {count} seguidores.",
  },
};
