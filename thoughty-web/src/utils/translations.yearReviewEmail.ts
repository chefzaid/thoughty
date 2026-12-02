import type { Language } from './translations';

/** The opt-in year in review email: its Profile section and what the unsubscribe page says once it is off. */
export type YearReviewEmailTranslationKey =
  | 'yearReviewEmailTitle'
  | 'yearReviewEmailIntro'
  | 'yearReviewEmailEnable'
  | 'yearReviewEmailEnableDescription'
  | 'yearReviewEmailPrivacy'
  | 'yearReviewEmailNext'
  | 'yearReviewEmailTurnedOn'
  | 'yearReviewEmailTurnedOff'
  | 'yearReviewEmailSaved'
  | 'yearReviewEmailLoadFailed'
  | 'yearReviewEmailSaveFailed'
  | 'yearReviewUnsubscribed';

export const yearReviewEmailTranslations: Record<Language, Record<YearReviewEmailTranslationKey, string>> = {
  en: {
    yearReviewEmailTitle: 'Year in review by email',
    yearReviewEmailIntro:
      'On January 1, get one email about the year just ended: how many entries, words and writing days, your longest streak and busiest month, your top tags, the moods you recorded, and a link to that year’s review.',
    yearReviewEmailEnable: 'Email me my year in review',
    yearReviewEmailEnableDescription: 'Off unless you turn it on. A year with no entries sends nothing.',
    yearReviewEmailPrivacy:
      'The email goes only to your verified address and holds no text from your entries, only counts, tag names and moods. Entries in the recycle bin and locked entries are left out, and no AI reads your entries.',
    yearReviewEmailNext: 'Next possible email: {date}.',
    yearReviewEmailTurnedOn: 'Year in review emails are on.',
    yearReviewEmailTurnedOff: 'Year in review emails are off.',
    yearReviewEmailSaved: 'Year in review email settings saved.',
    yearReviewEmailLoadFailed: 'The year in review email setting could not be loaded.',
    yearReviewEmailSaveFailed: 'The year in review email setting could not be saved.',
    yearReviewUnsubscribed:
      'You won’t receive year in review emails anymore. You can turn them back on in your profile at any time.',
  },
  fr: {
    yearReviewEmailTitle: 'Bilan de l’année par e-mail',
    yearReviewEmailIntro:
      'Le 1er janvier, recevez un e-mail sur l’année écoulée : le nombre d’entrées, de mots et de jours d’écriture, votre plus longue série et votre mois le plus actif, vos tags les plus utilisés, les humeurs que vous avez notées et un lien vers le bilan de cette année.',
    yearReviewEmailEnable: 'M’envoyer mon bilan de l’année par e-mail',
    yearReviewEmailEnableDescription: 'Désactivé tant que vous ne l’activez pas. Une année sans entrée n’envoie rien.',
    yearReviewEmailPrivacy:
      'L’e-mail est envoyé uniquement à votre adresse vérifiée et ne contient aucun texte de vos entrées, seulement des nombres, des noms de tags et des humeurs. Les entrées de la corbeille et les entrées verrouillées sont exclues, et aucune IA ne lit vos entrées.',
    yearReviewEmailNext: 'Prochain e-mail possible : {date}.',
    yearReviewEmailTurnedOn: 'Les e-mails de bilan de l’année sont activés.',
    yearReviewEmailTurnedOff: 'Les e-mails de bilan de l’année sont désactivés.',
    yearReviewEmailSaved: 'Réglages du bilan de l’année enregistrés.',
    yearReviewEmailLoadFailed: 'Le réglage du bilan de l’année n’a pas pu être chargé.',
    yearReviewEmailSaveFailed: 'Le réglage du bilan de l’année n’a pas pu être enregistré.',
    yearReviewUnsubscribed:
      'Vous ne recevrez plus les e-mails de bilan de l’année. Vous pouvez les réactiver à tout moment dans votre profil.',
  },
  es: {
    yearReviewEmailTitle: 'Resumen del año por correo',
    yearReviewEmailIntro:
      'El 1 de enero, recibe un correo sobre el año que acaba de terminar: cuántas entradas, palabras y días de escritura, tu racha más larga y tu mes con más actividad, tus etiquetas principales, los estados de ánimo que anotaste y un enlace al resumen de ese año.',
    yearReviewEmailEnable: 'Enviarme el resumen de mi año por correo',
    yearReviewEmailEnableDescription: 'Desactivado salvo que lo actives. Un año sin entradas no envía nada.',
    yearReviewEmailPrivacy:
      'El correo se envía solo a tu dirección verificada y no contiene ningún texto de tus entradas, solo recuentos, nombres de etiquetas y estados de ánimo. Las entradas de la papelera y las entradas bloqueadas quedan fuera, y ninguna IA lee tus entradas.',
    yearReviewEmailNext: 'Próximo correo posible: {date}.',
    yearReviewEmailTurnedOn: 'Los correos del resumen del año están activados.',
    yearReviewEmailTurnedOff: 'Los correos del resumen del año están desactivados.',
    yearReviewEmailSaved: 'Ajustes del correo del resumen del año guardados.',
    yearReviewEmailLoadFailed: 'No se pudo cargar el ajuste del correo del resumen del año.',
    yearReviewEmailSaveFailed: 'No se pudo guardar el ajuste del correo del resumen del año.',
    yearReviewUnsubscribed:
      'Ya no recibirás los correos del resumen del año. Puedes volver a activarlos en tu perfil cuando quieras.',
  },
};
