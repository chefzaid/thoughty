import type { Language } from './translations';

/**
 * Message requests: the switch in Profile, writing to a writer from the feed, the Requests tab of Messages, and
 * accepting, declining or blocking a request.
 */
export type MessageRequestsTranslationKey =
  | 'messageRequestsSetting'
  | 'messageRequestsSettingDescription'
  | 'messageRequestsSettingLoadError'
  | 'messageRequestsSettingSaveError'
  | 'messageRequestsTurnedOn'
  | 'messageRequestsTurnedOff'
  | 'messageRequestsTabs'
  | 'messageRequestsTab'
  | 'messageRequestsTabCount_one'
  | 'messageRequestsTabCount_other'
  | 'messageRequestsEmpty'
  | 'messageRequestsLoadError'
  | 'messageRequestReceived'
  | 'messageRequestSent'
  | 'messageRequestAccept'
  | 'messageRequestDecline'
  | 'messageRequestBlock'
  | 'messageRequestDeclineTitle'
  | 'messageRequestDeclineMessage'
  | 'messageRequestBlockTitle'
  | 'messageRequestBlockMessage'
  | 'messageRequestActionError'
  | 'messageRequestListLabel'
  | 'writeToWriter'
  | 'writeToWriterTitle'
  | 'writeToWriterRule'
  | 'writeToWriterMessage'
  | 'writeToWriterPlaceholder'
  | 'writeToWriterSend'
  | 'writeToWriterSending'
  | 'writeToWriterEmpty'
  | 'writeToWriterUnavailable';

export const messageRequestsTranslations: Record<Language, Record<MessageRequestsTranslationKey, string>> = {
  en: {
    messageRequestsSetting: "Accept message requests from writers I don't follow back",
    messageRequestsSettingDescription:
      'A writer you don’t follow each other with, who can see your public entries, may send you one first message. It waits in Messages › Requests, without a notification, until you accept it, decline it or block them. Nobody is told about a decline, and no email is sent.',
    messageRequestsSettingLoadError: 'Message requests could not be loaded.',
    messageRequestsSettingSaveError: 'Message requests could not be changed. Please try again.',
    messageRequestsTurnedOn: 'Message requests are on.',
    messageRequestsTurnedOff: 'Message requests are off. The requests already waiting stay in Requests.',
    messageRequestsTabs: 'Conversations and message requests',
    messageRequestsTab: 'Requests',
    messageRequestsTabCount_one: 'Requests ({count})',
    messageRequestsTabCount_other: 'Requests ({count})',
    messageRequestsEmpty:
      'No message requests. Turn them on in your Profile to let writers you don’t follow back write to you first.',
    messageRequestsLoadError: 'Your message requests could not be loaded. Try again later.',
    messageRequestReceived:
      '{username} doesn’t follow you back and sent you a message request. Accept it to answer; nobody is told if you decline.',
    messageRequestSent: 'Your message request is waiting for {username} to accept it. You can write again once they do.',
    messageRequestAccept: 'Accept',
    messageRequestDecline: 'Decline',
    messageRequestBlock: 'Block {username}',
    messageRequestDeclineTitle: 'Decline this request?',
    messageRequestDeclineMessage:
      'The request leaves your Messages. {username} isn’t told, and can’t write to you again until you follow each other.',
    messageRequestBlockTitle: 'Block {username}?',
    messageRequestBlockMessage:
      'The request is declined, and you and {username} no longer see each other’s entries, comments or messages. You can unblock them in your Profile.',
    messageRequestActionError: 'This request could not be answered. Please try again.',
    messageRequestListLabel: 'Message requests',
    writeToWriter: 'Write to {username}',
    writeToWriterTitle: 'Write to {username}',
    writeToWriterRule:
      'If you don’t follow each other, this goes as a message request: {username} reads it only if they accept requests, and you can write again once they accept it.',
    writeToWriterMessage: 'Your message',
    writeToWriterPlaceholder: 'Say why you’re writing',
    writeToWriterSend: 'Send',
    writeToWriterSending: 'Sending…',
    writeToWriterEmpty: 'Write a message first.',
    writeToWriterUnavailable: 'You can’t write to {username} for now.',
  },
  fr: {
    messageRequestsSetting: 'Accepter les demandes de message des auteurs que je ne suis pas en retour',
    messageRequestsSettingDescription:
      'Un auteur avec qui vous ne vous suivez pas l’un l’autre, et qui peut voir vos entrées publiques, peut vous envoyer un premier message. Il attend dans Messages › Demandes, sans notification, jusqu’à ce que vous l’acceptiez, le refusiez ou bloquiez son auteur. Personne n’est averti d’un refus, et aucun e-mail n’est envoyé.',
    messageRequestsSettingLoadError: 'Les demandes de message n’ont pas pu être chargées.',
    messageRequestsSettingSaveError: 'Les demandes de message n’ont pas pu être modifiées. Veuillez réessayer.',
    messageRequestsTurnedOn: 'Les demandes de message sont activées.',
    messageRequestsTurnedOff:
      'Les demandes de message sont désactivées. Les demandes déjà en attente restent dans Demandes.',
    messageRequestsTabs: 'Conversations et demandes de message',
    messageRequestsTab: 'Demandes',
    messageRequestsTabCount_one: 'Demandes ({count})',
    messageRequestsTabCount_other: 'Demandes ({count})',
    messageRequestsEmpty:
      'Aucune demande de message. Activez-les dans votre Profil pour que les auteurs que vous ne suivez pas en retour puissent vous écrire en premier.',
    messageRequestsLoadError: 'Vos demandes de message n’ont pas pu être chargées. Réessayez plus tard.',
    messageRequestReceived:
      '{username} ne vous suit pas en retour et vous a envoyé une demande de message. Acceptez-la pour répondre ; personne n’est averti si vous la refusez.',
    messageRequestSent:
      'Votre demande de message attend que {username} l’accepte. Vous pourrez écrire à nouveau dès que ce sera fait.',
    messageRequestAccept: 'Accepter',
    messageRequestDecline: 'Refuser',
    messageRequestBlock: 'Bloquer {username}',
    messageRequestDeclineTitle: 'Refuser cette demande ?',
    messageRequestDeclineMessage:
      'La demande quitte vos Messages. {username} n’est pas averti et ne pourra plus vous écrire tant que vous ne vous suivez pas l’un l’autre.',
    messageRequestBlockTitle: 'Bloquer {username} ?',
    messageRequestBlockMessage:
      'La demande est refusée, et {username} et vous ne voyez plus les entrées, commentaires ni messages l’un de l’autre. Vous pouvez le débloquer dans votre Profil.',
    messageRequestActionError: 'Cette demande n’a pas pu recevoir de réponse. Veuillez réessayer.',
    messageRequestListLabel: 'Demandes de message',
    writeToWriter: 'Écrire à {username}',
    writeToWriterTitle: 'Écrire à {username}',
    writeToWriterRule:
      'Si vous ne vous suivez pas l’un l’autre, ce message part en demande : {username} ne le lit que s’il accepte les demandes, et vous pourrez écrire à nouveau dès qu’il l’aura acceptée.',
    writeToWriterMessage: 'Votre message',
    writeToWriterPlaceholder: 'Dites pourquoi vous écrivez',
    writeToWriterSend: 'Envoyer',
    writeToWriterSending: 'Envoi…',
    writeToWriterEmpty: 'Écrivez d’abord un message.',
    writeToWriterUnavailable: 'Vous ne pouvez pas écrire à {username} pour l’instant.',
  },
  es: {
    messageRequestsSetting: 'Aceptar solicitudes de mensaje de personas a las que no sigo',
    messageRequestsSettingDescription:
      'Una persona con la que no se siguen mutuamente y que puede ver tus entradas públicas puede enviarte un primer mensaje. Espera en Mensajes › Solicitudes, sin notificación, hasta que lo aceptes, lo rechaces o la bloquees. A nadie se le avisa de un rechazo, y no se envía ningún correo.',
    messageRequestsSettingLoadError: 'No se pudieron cargar las solicitudes de mensaje.',
    messageRequestsSettingSaveError: 'No se pudieron cambiar las solicitudes de mensaje. Vuelve a intentarlo.',
    messageRequestsTurnedOn: 'Las solicitudes de mensaje están activadas.',
    messageRequestsTurnedOff:
      'Las solicitudes de mensaje están desactivadas. Las solicitudes que ya esperan se quedan en Solicitudes.',
    messageRequestsTabs: 'Conversaciones y solicitudes de mensaje',
    messageRequestsTab: 'Solicitudes',
    messageRequestsTabCount_one: 'Solicitudes ({count})',
    messageRequestsTabCount_other: 'Solicitudes ({count})',
    messageRequestsEmpty:
      'No hay solicitudes de mensaje. Actívalas en tu Perfil para que las personas a las que no sigues puedan escribirte primero.',
    messageRequestsLoadError: 'No se pudieron cargar tus solicitudes de mensaje. Vuelve a intentarlo más tarde.',
    messageRequestReceived:
      '{username} no te sigue y te envió una solicitud de mensaje. Acéptala para responder; a nadie se le avisa si la rechazas.',
    messageRequestSent:
      'Tu solicitud de mensaje espera a que {username} la acepte. Podrás volver a escribir cuando lo haga.',
    messageRequestAccept: 'Aceptar',
    messageRequestDecline: 'Rechazar',
    messageRequestBlock: 'Bloquear a {username}',
    messageRequestDeclineTitle: '¿Rechazar esta solicitud?',
    messageRequestDeclineMessage:
      'La solicitud sale de tus Mensajes. A {username} no se le avisa, y no puede volver a escribirte hasta que se sigan mutuamente.',
    messageRequestBlockTitle: '¿Bloquear a {username}?',
    messageRequestBlockMessage:
      'La solicitud se rechaza, y tú y {username} dejan de ver las entradas, los comentarios y los mensajes del otro. Puedes desbloquear a esta persona en tu Perfil.',
    messageRequestActionError: 'No se pudo responder a esta solicitud. Vuelve a intentarlo.',
    messageRequestListLabel: 'Solicitudes de mensaje',
    writeToWriter: 'Escribir a {username}',
    writeToWriterTitle: 'Escribir a {username}',
    writeToWriterRule:
      'Si no se siguen mutuamente, esto se envía como solicitud de mensaje: {username} solo lo lee si acepta solicitudes, y podrás volver a escribir cuando la acepte.',
    writeToWriterMessage: 'Tu mensaje',
    writeToWriterPlaceholder: 'Cuenta por qué escribes',
    writeToWriterSend: 'Enviar',
    writeToWriterSending: 'Enviando…',
    writeToWriterEmpty: 'Escribe primero un mensaje.',
    writeToWriterUnavailable: 'Por ahora no puedes escribir a {username}.',
  },
};
