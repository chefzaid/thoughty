import type { Language } from './translations';

/** The writing reminder on the writer's devices (web push): its Profile section, and the note under the shared schedule. */
export type WritingReminderPushTranslationKey =
  | 'writingReminderPushTitle'
  | 'writingReminderPushIntro'
  | 'writingReminderPushEnable'
  | 'writingReminderPushEnableDescription'
  | 'writingReminderPushPrivacy'
  | 'writingReminderPushUnavailable'
  | 'writingReminderPushUnsupported'
  | 'writingReminderPushBlocked'
  | 'writingReminderPushTurnedOn'
  | 'writingReminderPushTurnedOff'
  | 'writingReminderPushFailed'
  | 'writingReminderPushLoadFailed'
  | 'writingReminderPushRemoveFailed'
  | 'writingReminderPushDevices'
  | 'writingReminderPushDevice'
  | 'writingReminderPushUnknownBrowser'
  | 'writingReminderPushUnknownSystem'
  | 'writingReminderPushThisDevice'
  | 'writingReminderPushAdded'
  | 'writingReminderPushRemove'
  | 'writingReminderPushRemoveLabel'
  | 'writingReminderPushRemoved'
  | 'writingReminderScheduleShared';

export const writingReminderPushTranslations: Record<Language, Record<WritingReminderPushTranslationKey, string>> = {
  en: {
    writingReminderPushTitle: 'Writing reminder on your devices',
    writingReminderPushIntro:
      'Get the writing reminder as a notification on this phone or computer, at the hour, time zone and diary chosen under Writing reminder by email, with or without the email.',
    writingReminderPushEnable: 'Writing reminder on this device',
    writingReminderPushEnableDescription:
      'Your browser asks for permission when you turn it on. A day that already has an entry sends nothing.',
    writingReminderPushPrivacy:
      'The notification says “Time to write” and, outside quiet mode, your streak: nothing from your journal. It travels encrypted for this device through your browser’s push service (Google, Mozilla, Microsoft or Apple).',
    writingReminderPushUnavailable: 'Reminders on devices aren’t available on this server.',
    writingReminderPushUnsupported:
      'This browser can’t show Thoughty’s notifications here. On iPhone and iPad, add Thoughty to the Home Screen and open it from there first.',
    writingReminderPushBlocked:
      'Notifications are blocked for Thoughty in this browser. Allow them in the browser’s settings for this site, then try again.',
    writingReminderPushTurnedOn: 'The writing reminder is on for this device.',
    writingReminderPushTurnedOff: 'The writing reminder is off for this device.',
    writingReminderPushFailed: 'The reminder could not be turned on for this device.',
    writingReminderPushLoadFailed: 'Your devices could not be loaded.',
    writingReminderPushRemoveFailed: 'The device could not be removed.',
    writingReminderPushDevices: 'Devices with the reminder',
    writingReminderPushDevice: '{browser} on {system}',
    writingReminderPushUnknownBrowser: 'A browser',
    writingReminderPushUnknownSystem: 'an unknown system',
    writingReminderPushThisDevice: 'This device',
    writingReminderPushAdded: 'Added {date}',
    writingReminderPushRemove: 'Remove',
    writingReminderPushRemoveLabel: 'Remove {device}, added {date}',
    writingReminderPushRemoved: '{device} won’t get the reminder anymore.',
    writingReminderScheduleShared: 'This hour, time zone and diary are also those of the reminder on your devices.',
  },
  fr: {
    writingReminderPushTitle: 'Rappel d’écriture sur vos appareils',
    writingReminderPushIntro:
      'Recevez le rappel d’écriture en notification sur ce téléphone ou cet ordinateur, à l’heure, dans le fuseau et pour le journal choisis sous Rappel d’écriture par e-mail, avec ou sans l’e-mail.',
    writingReminderPushEnable: 'Rappel d’écriture sur cet appareil',
    writingReminderPushEnableDescription:
      'Votre navigateur demande l’autorisation quand vous l’activez. Un jour qui a déjà une entrée n’envoie rien.',
    writingReminderPushPrivacy:
      'La notification dit « Un moment pour écrire » et, hors mode calme, votre série : rien de votre journal. Elle passe chiffrée pour cet appareil par le service de notifications de votre navigateur (Google, Mozilla, Microsoft ou Apple).',
    writingReminderPushUnavailable: 'Les rappels sur les appareils ne sont pas disponibles sur ce serveur.',
    writingReminderPushUnsupported:
      'Ce navigateur ne peut pas afficher les notifications de Thoughty ici. Sur iPhone et iPad, ajoutez d’abord Thoughty à l’écran d’accueil et ouvrez-le depuis celui-ci.',
    writingReminderPushBlocked:
      'Les notifications sont bloquées pour Thoughty dans ce navigateur. Autorisez-les dans les réglages du navigateur pour ce site, puis réessayez.',
    writingReminderPushTurnedOn: 'Le rappel d’écriture est activé sur cet appareil.',
    writingReminderPushTurnedOff: 'Le rappel d’écriture est désactivé sur cet appareil.',
    writingReminderPushFailed: 'Le rappel n’a pas pu être activé sur cet appareil.',
    writingReminderPushLoadFailed: 'Vos appareils n’ont pas pu être chargés.',
    writingReminderPushRemoveFailed: 'L’appareil n’a pas pu être retiré.',
    writingReminderPushDevices: 'Appareils avec le rappel',
    writingReminderPushDevice: '{browser} sur {system}',
    writingReminderPushUnknownBrowser: 'Un navigateur',
    writingReminderPushUnknownSystem: 'un système inconnu',
    writingReminderPushThisDevice: 'Cet appareil',
    writingReminderPushAdded: 'Ajouté le {date}',
    writingReminderPushRemove: 'Retirer',
    writingReminderPushRemoveLabel: 'Retirer {device}, ajouté le {date}',
    writingReminderPushRemoved: '{device} ne recevra plus le rappel.',
    writingReminderScheduleShared: 'Cette heure, ce fuseau et ce journal sont aussi ceux du rappel sur vos appareils.',
  },
};
