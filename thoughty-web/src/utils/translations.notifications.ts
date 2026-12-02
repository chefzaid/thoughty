import type { Language } from './translations';

/**
 * Notifications: the bell in the navigation, its list, the one feed entry a notification opens, and the feed's
 * banner offering the new entries of followed writers that the real-time socket announced.
 */
export type NotificationsTranslationKey =
  | 'notifications'
  | 'notificationsNew_one'
  | 'notificationsNew_other'
  | 'notificationsNewQuiet'
  | 'notificationsEmpty'
  | 'notificationsLoadError'
  | 'notificationNew'
  | 'notificationComment'
  | 'notificationEntryLike'
  | 'notificationCommentLike'
  | 'notificationFollow'
  | 'notificationEntryTitle'
  | 'notificationYourEntry'
  | 'notificationTheEntry'
  | 'feedOneEntry'
  | 'feedShowWholeFeed'
  | 'feedEntryGone'
  | 'feedNewEntries'
  | 'feedShowNewEntries';

export const notificationsTranslations: Record<Language, Record<NotificationsTranslationKey, string>> = {
  en: {
    notifications: 'Notifications',
    notificationsNew_one: 'Notifications, {count} new',
    notificationsNew_other: 'Notifications, {count} new',
    notificationsNewQuiet: 'Notifications, some new',
    notificationsEmpty: 'Nothing yet. Comments and likes on your public entries, likes on your comments, new followers and messages will show here.',
    notificationsLoadError: 'Your notifications could not be loaded.',
    notificationNew: 'New',
    notificationComment: '{username} commented on {entry}',
    notificationEntryLike: '{username} liked {entry}',
    notificationCommentLike: '{username} liked your comment on {entry}',
    notificationFollow: '{username} started following you',
    notificationEntryTitle: '“{title}”',
    notificationYourEntry: 'your entry of {date}',
    notificationTheEntry: 'the entry of {date}',
    feedOneEntry: 'One entry, from your notifications',
    feedShowWholeFeed: 'Show the whole feed',
    feedEntryGone: 'This entry is no longer in the feed.',
    feedNewEntries: 'New entries from writers you follow',
    feedShowNewEntries: 'Show',
  },
  fr: {
    notifications: 'Notifications',
    notificationsNew_one: 'Notifications, {count} nouvelle',
    notificationsNew_other: 'Notifications, {count} nouvelles',
    notificationsNewQuiet: 'Notifications, du nouveau',
    notificationsEmpty: 'Rien pour l’instant. Les commentaires et les mentions J’aime sur vos entrées publiques, les mentions J’aime sur vos commentaires, vos nouveaux abonnés et vos messages s’afficheront ici.',
    notificationsLoadError: 'Vos notifications n’ont pas pu être chargées.',
    notificationNew: 'Nouveau',
    notificationComment: '{username} a commenté {entry}',
    notificationEntryLike: '{username} a aimé {entry}',
    notificationCommentLike: '{username} a aimé votre commentaire sur {entry}',
    notificationFollow: '{username} vous suit désormais',
    notificationEntryTitle: '« {title} »',
    notificationYourEntry: 'votre entrée du {date}',
    notificationTheEntry: 'l’entrée du {date}',
    feedOneEntry: 'Une entrée, depuis vos notifications',
    feedShowWholeFeed: 'Afficher tout le fil',
    feedEntryGone: 'Cette entrée n’est plus dans le fil.',
    feedNewEntries: 'Nouvelles entrées des auteurs que vous suivez',
    feedShowNewEntries: 'Afficher',
  },
  es: {
    notifications: 'Notificaciones',
    notificationsNew_one: 'Notificaciones, {count} nueva',
    notificationsNew_other: 'Notificaciones, {count} nuevas',
    notificationsNewQuiet: 'Notificaciones, algunas nuevas',
    notificationsEmpty:
      'Nada por ahora. Aquí aparecerán los comentarios y los me gusta en tus entradas públicas, los me gusta en tus comentarios, los nuevos seguidores y los mensajes.',
    notificationsLoadError: 'No se pudieron cargar tus notificaciones.',
    notificationNew: 'Nueva',
    notificationComment: '{username} comentó {entry}',
    notificationEntryLike: 'A {username} le gustó {entry}',
    notificationCommentLike: 'A {username} le gustó tu comentario en {entry}',
    notificationFollow: '{username} empezó a seguirte',
    notificationEntryTitle: '«{title}»',
    notificationYourEntry: 'tu entrada del {date}',
    notificationTheEntry: 'la entrada del {date}',
    feedOneEntry: 'Una entrada, desde tus notificaciones',
    feedShowWholeFeed: 'Mostrar todo el feed',
    feedEntryGone: 'Esta entrada ya no está en el feed.',
    feedNewEntries: 'Entradas nuevas de personas a las que sigues',
    feedShowNewEntries: 'Mostrar',
  },
};
