import type { Language } from './translations';

/**
 * An entry's AI chat shared under it: the writer's share controls in the chat, the feed's button and the read-only
 * copy readers open, its notifications, its report and the admins' queue.
 */
export type SharedAiChatTranslationKey =
  | 'aiChatShareSection'
  | 'aiChatShare'
  | 'aiChatShareHint'
  | 'aiChatSharePrivateHint'
  | 'aiChatSharedSince'
  | 'aiChatSharedHidden'
  | 'aiChatShareBehind'
  | 'aiChatShareUpdate'
  | 'aiChatUnshare'
  | 'aiChatUnshareTitle'
  | 'aiChatUnshareMessage'
  | 'aiChatShareLoadError'
  | 'aiChatShareError'
  | 'aiChatUnshareError'
  | 'aiChatSharedButton'
  | 'aiChatSharedTitle'
  | 'aiChatSharedIntro'
  | 'aiChatSharedAi'
  | 'aiChatSharedLoadError'
  | 'aiChatSharedComments'
  | 'likeAiChatBy'
  | 'reportAiChat'
  | 'reportAiChatTitle'
  | 'notificationAiChatLike'
  | 'notificationAiChatComment'
  | 'notificationModeration_remove_ai_chat'
  | 'moderationAiChatReports_one'
  | 'moderationAiChatReports_other'
  | 'moderationAiChatShow'
  | 'moderationAiChatGone'
  | 'moderationAiResultAiChat'
  | 'moderationRemoveAiChat';

export const sharedAiChatTranslations: Record<Language, Record<SharedAiChatTranslationKey, string>> = {
  en: {
    aiChatShareSection: 'Share this chat',
    aiChatShare: 'Share under the entry',
    aiChatShareHint: 'Readers of the entry see a read-only copy of this chat as it is now, and can like and comment on it.',
    aiChatSharePrivateHint: 'Make the entry public, or share it with selected people, to share this chat under it.',
    aiChatSharedSince: 'Shared under the entry since {date}.',
    aiChatSharedHidden: 'Hidden from readers while the entry is private.',
    aiChatShareBehind: 'Messages sent since are not shared until you update the shared copy.',
    aiChatShareUpdate: 'Update shared copy',
    aiChatUnshare: 'Unshare',
    aiChatUnshareTitle: 'Unshare this AI chat?',
    aiChatUnshareMessage: 'Readers will no longer see it, and its likes and comments are removed for good.',
    aiChatShareLoadError: 'Whether this chat is shared could not be checked.',
    aiChatShareError: 'The chat could not be shared. Try again.',
    aiChatUnshareError: 'The chat could not be unshared. Try again.',
    aiChatSharedButton: 'AI chat shared',
    aiChatSharedTitle: 'AI chat shared by {username}',
    aiChatSharedIntro: 'A read-only copy of {username}’s conversation with the AI about this entry, shared on {date}.',
    aiChatSharedAi: 'AI',
    aiChatSharedLoadError: 'This AI chat could not be loaded.',
    aiChatSharedComments: 'Comments on this chat',
    likeAiChatBy: 'Like the AI chat {username} shared',
    reportAiChat: 'Report this AI chat',
    reportAiChatTitle: 'Report the AI chat {username} shared',
    notificationAiChatLike: '{username} liked the AI chat you shared under {entry}',
    notificationAiChatComment: '{username} commented on the AI chat you shared under {entry}',
    notificationModeration_remove_ai_chat: 'An admin removed the AI chat you shared under {entry}, with its likes and comments.',
    moderationAiChatReports_one: '{count} report is about the AI chat shared under it.',
    moderationAiChatReports_other: '{count} reports are about the AI chat shared under it.',
    moderationAiChatShow: 'Read the shared AI chat',
    moderationAiChatGone: 'Its writer has unshared the AI chat since.',
    moderationAiResultAiChat: 'AI chat',
    moderationRemoveAiChat: 'Remove the shared AI chat, with its likes and comments',
  },
  fr: {
    aiChatShareSection: 'Partager cette discussion',
    aiChatShare: 'Partager sous l’entrée',
    aiChatShareHint: 'Les lecteurs de l’entrée voient une copie de cette discussion telle qu’elle est maintenant, sans pouvoir la modifier, et peuvent l’aimer et la commenter.',
    aiChatSharePrivateHint: 'Rendez l’entrée publique, ou partagez-la avec des personnes choisies, pour partager cette discussion en dessous.',
    aiChatSharedSince: 'Partagée sous l’entrée depuis le {date}.',
    aiChatSharedHidden: 'Masquée aux lecteurs tant que l’entrée est privée.',
    aiChatShareBehind: 'Les messages envoyés depuis ne sont pas partagés tant que vous ne mettez pas à jour la copie partagée.',
    aiChatShareUpdate: 'Mettre à jour la copie partagée',
    aiChatUnshare: 'Ne plus partager',
    aiChatUnshareTitle: 'Ne plus partager cette discussion IA ?',
    aiChatUnshareMessage: 'Les lecteurs ne la verront plus, et ses mentions J’aime et ses commentaires sont supprimés définitivement.',
    aiChatShareLoadError: 'Impossible de vérifier si cette discussion est partagée.',
    aiChatShareError: 'La discussion n’a pas pu être partagée. Réessayez.',
    aiChatUnshareError: 'Le partage de la discussion n’a pas pu être retiré. Réessayez.',
    aiChatSharedButton: 'Discussion IA partagée',
    aiChatSharedTitle: 'Discussion IA partagée par {username}',
    aiChatSharedIntro: 'Une copie, en lecture seule, de la discussion de {username} avec l’IA sur cette entrée, partagée le {date}.',
    aiChatSharedAi: 'IA',
    aiChatSharedLoadError: 'Impossible de charger cette discussion IA.',
    aiChatSharedComments: 'Commentaires sur cette discussion',
    likeAiChatBy: 'Aimer la discussion IA partagée par {username}',
    reportAiChat: 'Signaler cette discussion IA',
    reportAiChatTitle: 'Signaler la discussion IA partagée par {username}',
    notificationAiChatLike: '{username} a aimé la discussion IA que vous avez partagée sous {entry}',
    notificationAiChatComment: '{username} a commenté la discussion IA que vous avez partagée sous {entry}',
    notificationModeration_remove_ai_chat: 'Un administrateur a retiré la discussion IA que vous aviez partagée sous {entry}, avec ses mentions J’aime et ses commentaires.',
    moderationAiChatReports_one: '{count} signalement porte sur la discussion IA partagée sous l’entrée.',
    moderationAiChatReports_other: '{count} signalements portent sur la discussion IA partagée sous l’entrée.',
    moderationAiChatShow: 'Lire la discussion IA partagée',
    moderationAiChatGone: 'Son auteur ne la partage plus.',
    moderationAiResultAiChat: 'Discussion IA',
    moderationRemoveAiChat: 'Retirer la discussion IA partagée, avec ses mentions J’aime et ses commentaires',
  },
};
