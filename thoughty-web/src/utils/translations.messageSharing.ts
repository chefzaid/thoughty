import type { Language } from './translations';

/**
 * Messages beyond the Messages page: their notifications in the bell, the entry card's Discuss choices, sharing a
 * public entry with a writer in a message, and the shared entry shown in a conversation.
 */
export type MessageSharingTranslationKey =
  | 'notificationMessage_one'
  | 'notificationMessage_other'
  | 'notificationMessageQuiet'
  | 'discussThisEntry'
  | 'discussWithAi'
  | 'discussWithSomeone'
  | 'discussWithSomeoneTitle'
  | 'discussWithSomeoneRule'
  | 'discussWithSomeoneNotPublic'
  | 'discussWithSomeoneWriters'
  | 'discussWithSomeoneNoWriters'
  | 'discussWithSomeoneMessage'
  | 'discussWithSomeonePlaceholder'
  | 'discussWithSomeoneChooseWriter'
  | 'discussWithSomeoneWriteMessage'
  | 'discussWithSomeoneSend'
  | 'discussWithSomeoneSending'
  | 'messageSharedEntry'
  | 'messageSharedEntryOpen'
  | 'messageSharedEntryGone';

export const messageSharingTranslations: Record<Language, Record<MessageSharingTranslationKey, string>> = {
  en: {
    notificationMessage_one: '{username} sent you a message',
    notificationMessage_other: '{username} sent you {count} messages',
    notificationMessageQuiet: '{username} wrote to you',
    discussThisEntry: 'Discuss this entry',
    discussWithAi: 'With AI',
    discussWithSomeone: 'With someone',
    discussWithSomeoneTitle: 'Discuss with someone',
    discussWithSomeoneRule: 'Only a public entry can be shared, with a writer you follow who follows you back or in one of your groups: each one sees it only while they can read it in the feed.',
    discussWithSomeoneNotPublic: 'This entry is private. Make it public first to share it in a message.',
    discussWithSomeoneWriters: 'Write to',
    discussWithSomeoneNoWriters: 'Once you and another writer follow each other, you can share your public entries with them here.',
    discussWithSomeoneMessage: 'Your message',
    discussWithSomeonePlaceholder: 'What would you like to talk about?',
    discussWithSomeoneChooseWriter: 'Choose who to write to.',
    discussWithSomeoneWriteMessage: 'Write a message to go with the entry.',
    discussWithSomeoneSend: 'Send and open the conversation',
    discussWithSomeoneSending: 'Sending…',
    messageSharedEntry: 'Shared entry: {entry}',
    messageSharedEntryOpen: 'Open in the feed',
    messageSharedEntryGone: 'The entry shared here is no longer public.',
  },
  fr: {
    notificationMessage_one: '{username} vous a envoyé un message',
    notificationMessage_other: '{username} vous a envoyé {count} messages',
    notificationMessageQuiet: '{username} vous a écrit',
    discussThisEntry: 'Discuter de cette entrée',
    discussWithAi: 'Avec l’IA',
    discussWithSomeone: 'Avec quelqu’un',
    discussWithSomeoneTitle: 'Discuter avec quelqu’un',
    discussWithSomeoneRule: 'Seule une entrée publique peut être partagée, avec une personne que vous suivez et qui vous suit, ou dans l’un de vos groupes : chacun ne la voit que tant qu’il peut la lire dans le fil.',
    discussWithSomeoneNotPublic: 'Cette entrée est privée. Rendez-la publique pour la partager dans un message.',
    discussWithSomeoneWriters: 'Écrire à',
    discussWithSomeoneNoWriters: 'Dès que vous et une autre personne vous suivez mutuellement, vous pouvez lui partager ici vos entrées publiques.',
    discussWithSomeoneMessage: 'Votre message',
    discussWithSomeonePlaceholder: 'De quoi aimeriez-vous parler ?',
    discussWithSomeoneChooseWriter: 'Choisissez à qui écrire.',
    discussWithSomeoneWriteMessage: 'Écrivez un message pour accompagner l’entrée.',
    discussWithSomeoneSend: 'Envoyer et ouvrir la conversation',
    discussWithSomeoneSending: 'Envoi…',
    messageSharedEntry: 'Entrée partagée : {entry}',
    messageSharedEntryOpen: 'Ouvrir dans le fil',
    messageSharedEntryGone: 'L’entrée partagée ici n’est plus publique.',
  },
  es: {
    notificationMessage_one: '{username} te envió un mensaje',
    notificationMessage_other: '{username} te envió {count} mensajes',
    notificationMessageQuiet: '{username} te escribió',
    discussThisEntry: 'Hablar de esta entrada',
    discussWithAi: 'Con la IA',
    discussWithSomeone: 'Con alguien',
    discussWithSomeoneTitle: 'Hablar con alguien',
    discussWithSomeoneRule:
      'Solo se puede compartir una entrada pública, con alguien a quien sigues y que te sigue o en uno de tus grupos: cada persona solo la ve mientras pueda leerla en el feed.',
    discussWithSomeoneNotPublic: 'Esta entrada es privada. Hazla pública primero para compartirla en un mensaje.',
    discussWithSomeoneWriters: 'Escribir a',
    discussWithSomeoneNoWriters:
      'Cuando tú y otra persona se sigan mutuamente, podrás compartir aquí tus entradas públicas con ella.',
    discussWithSomeoneMessage: 'Tu mensaje',
    discussWithSomeonePlaceholder: '¿De qué te gustaría hablar?',
    discussWithSomeoneChooseWriter: 'Elige a quién escribir.',
    discussWithSomeoneWriteMessage: 'Escribe un mensaje para acompañar la entrada.',
    discussWithSomeoneSend: 'Enviar y abrir la conversación',
    discussWithSomeoneSending: 'Enviando…',
    messageSharedEntry: 'Entrada compartida: {entry}',
    messageSharedEntryOpen: 'Abrir en el feed',
    messageSharedEntryGone: 'La entrada compartida aquí ya no es pública.',
  },
};
