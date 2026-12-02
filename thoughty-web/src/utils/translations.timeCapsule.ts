import type { Language } from './translations';

/** Time capsules: sealing an entry in the composer, the sealed card, opening early, and Highlights. */
export type TimeCapsuleTranslationKey =
  | 'timeCapsuleSeal'
  | 'timeCapsuleOpensOn'
  | 'timeCapsuleOpenHour'
  | 'timeCapsuleSealHint'
  | 'timeCapsuleDateRequired'
  | 'timeCapsuleVisibilityLocked'
  | 'timeCapsuleCardTitle'
  | 'timeCapsuleSealedUntil'
  | 'timeCapsuleSealedHint'
  | 'timeCapsuleOpenEarly'
  | 'timeCapsuleOpenEarlyTitle'
  | 'timeCapsuleOpenEarlyMessage'
  | 'timeCapsuleOpenEarlyConfirm'
  | 'timeCapsuleOpened'
  | 'timeCapsuleOpenFailed'
  | 'timeCapsuleSealedLabel'
  | 'timeCapsuleHighlightsTitle'
  | 'timeCapsuleSealedOn'
  | 'timeCapsuleOpenedEarly';

export const timeCapsuleTranslations: Record<Language, Record<TimeCapsuleTranslationKey, string>> = {
  en: {
    timeCapsuleSeal: 'Seal as a time capsule',
    timeCapsuleOpensOn: 'Opens on',
    timeCapsuleOpenHour: 'Opens at',
    timeCapsuleSealHint:
      'It opens at that time in your time zone ({zone}). Until then its words, title, tags, mood and files stay hidden, even from you, and it stays private. It is emailed to you when it opens.',
    timeCapsuleDateRequired: 'Choose an opening date from tomorrow up to 50 years ahead.',
    timeCapsuleVisibilityLocked: 'A time capsule stays private while it is sealed',
    timeCapsuleCardTitle: 'Time capsule',
    timeCapsuleSealedUntil: 'Sealed until {date}',
    timeCapsuleSealedHint: 'Its words, title, tags and files stay hidden until then. It will be emailed to you when it opens.',
    timeCapsuleOpenEarly: 'Open early',
    timeCapsuleOpenEarlyTitle: 'Open this time capsule now?',
    timeCapsuleOpenEarlyMessage: 'It was sealed until {date}. Opening it now shows it in your journal straight away and cannot be undone; no email is sent.',
    timeCapsuleOpenEarlyConfirm: 'Open now',
    timeCapsuleOpened: 'Time capsule opened',
    timeCapsuleOpenFailed: 'Could not open the time capsule. Please try again.',
    timeCapsuleSealedLabel: 'Sealed time capsule',
    timeCapsuleHighlightsTitle: 'Time capsules opened',
    timeCapsuleSealedOn: 'Sealed on {date}',
    timeCapsuleOpenedEarly: 'Opened early',
  },
  fr: {
    timeCapsuleSeal: 'Sceller comme capsule temporelle',
    timeCapsuleOpensOn: 'S’ouvre le',
    timeCapsuleOpenHour: 'À l’heure',
    timeCapsuleSealHint:
      'Elle s’ouvre à cette heure dans votre fuseau horaire ({zone}). D’ici là, ses mots, son titre, ses tags, son humeur et ses fichiers restent cachés, même pour vous, et elle reste privée. Elle vous est envoyée par e-mail à son ouverture.',
    timeCapsuleDateRequired: 'Choisissez une date d’ouverture entre demain et dans 50 ans.',
    timeCapsuleVisibilityLocked: 'Une capsule temporelle reste privée tant qu’elle est scellée',
    timeCapsuleCardTitle: 'Capsule temporelle',
    timeCapsuleSealedUntil: 'Scellée jusqu’au {date}',
    timeCapsuleSealedHint: 'Ses mots, son titre, ses tags et ses fichiers restent cachés jusque-là. Elle vous sera envoyée par e-mail à son ouverture.',
    timeCapsuleOpenEarly: 'Ouvrir maintenant',
    timeCapsuleOpenEarlyTitle: 'Ouvrir cette capsule temporelle maintenant ?',
    timeCapsuleOpenEarlyMessage: 'Elle était scellée jusqu’au {date}. L’ouvrir maintenant l’affiche aussitôt dans votre journal, sans retour possible ; aucun e-mail n’est envoyé.',
    timeCapsuleOpenEarlyConfirm: 'Ouvrir',
    timeCapsuleOpened: 'Capsule temporelle ouverte',
    timeCapsuleOpenFailed: 'Impossible d’ouvrir la capsule temporelle. Veuillez réessayer.',
    timeCapsuleSealedLabel: 'Capsule temporelle scellée',
    timeCapsuleHighlightsTitle: 'Capsules temporelles ouvertes',
    timeCapsuleSealedOn: 'Scellée le {date}',
    timeCapsuleOpenedEarly: 'Ouverte en avance',
  },
  es: {
    timeCapsuleSeal: 'Sellar como cápsula del tiempo',
    timeCapsuleOpensOn: 'Se abre el',
    timeCapsuleOpenHour: 'Se abre a las',
    timeCapsuleSealHint:
      'Se abre a esa hora en tu zona horaria ({zone}). Hasta entonces sus palabras, su título, sus etiquetas, su estado de ánimo y sus archivos quedan ocultos, incluso para ti, y sigue siendo privada. Se te envía por correo cuando se abre.',
    timeCapsuleDateRequired: 'Elige una fecha de apertura entre mañana y dentro de 50 años.',
    timeCapsuleVisibilityLocked: 'Una cápsula del tiempo sigue siendo privada mientras está sellada',
    timeCapsuleCardTitle: 'Cápsula del tiempo',
    timeCapsuleSealedUntil: 'Sellada hasta el {date}',
    timeCapsuleSealedHint:
      'Sus palabras, su título, sus etiquetas y sus archivos quedan ocultos hasta entonces. Se te enviará por correo cuando se abra.',
    timeCapsuleOpenEarly: 'Abrir antes de tiempo',
    timeCapsuleOpenEarlyTitle: '¿Abrir ahora esta cápsula del tiempo?',
    timeCapsuleOpenEarlyMessage:
      'Estaba sellada hasta el {date}. Abrirla ahora la muestra de inmediato en tu diario y no se puede deshacer; no se envía ningún correo.',
    timeCapsuleOpenEarlyConfirm: 'Abrir ahora',
    timeCapsuleOpened: 'Cápsula del tiempo abierta',
    timeCapsuleOpenFailed: 'No se pudo abrir la cápsula del tiempo. Vuelve a intentarlo.',
    timeCapsuleSealedLabel: 'Cápsula del tiempo sellada',
    timeCapsuleHighlightsTitle: 'Cápsulas del tiempo abiertas',
    timeCapsuleSealedOn: 'Sellada el {date}',
    timeCapsuleOpenedEarly: 'Abierta antes de tiempo',
  },
};
