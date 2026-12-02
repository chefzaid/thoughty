import type { Language } from './translations';

/** The opt-in "On this day" email: its Profile section and what the unsubscribe page says once it is off. */
export type OnThisDayEmailTranslationKey =
  | 'onThisDayEmailTitle'
  | 'onThisDayEmailIntro'
  | 'onThisDayEmailEnable'
  | 'onThisDayEmailEnableDescription'
  | 'onThisDayEmailPrivacy'
  | 'onThisDayEmailNext'
  | 'onThisDayEmailTurnedOn'
  | 'onThisDayEmailTurnedOff'
  | 'onThisDayEmailSaved'
  | 'onThisDayEmailLoadFailed'
  | 'onThisDayEmailSaveFailed'
  | 'onThisDayUnsubscribed';

export const onThisDayEmailTranslations: Record<Language, Record<OnThisDayEmailTranslationKey, string>> = {
  en: {
    onThisDayEmailTitle: 'On this day by email',
    onThisDayEmailIntro:
      'On days when you wrote in earlier years, get one email with those entries: each title, its first lines, and a link to open it in your journal.',
    onThisDayEmailEnable: 'Email me “On this day”',
    onThisDayEmailEnableDescription: 'Off unless you turn it on. Days without past entries send nothing.',
    onThisDayEmailPrivacy:
      'The email goes only to your verified address and can include private entries, never more than their title and first 200 characters. Entries in the recycle bin are left out.',
    onThisDayEmailNext: 'Next possible email: {date}.',
    onThisDayEmailTurnedOn: '“On this day” emails are on.',
    onThisDayEmailTurnedOff: '“On this day” emails are off.',
    onThisDayEmailSaved: '“On this day” email settings saved.',
    onThisDayEmailLoadFailed: 'The “On this day” email setting could not be loaded.',
    onThisDayEmailSaveFailed: 'The “On this day” email setting could not be saved.',
    onThisDayUnsubscribed:
      'You won’t receive “On this day” emails anymore. You can turn them back on in your profile at any time.',
  },
  fr: {
    onThisDayEmailTitle: 'Ce jour-là par e-mail',
    onThisDayEmailIntro:
      'Les jours où vous avez écrit les années passées, recevez un e-mail avec ces entrées : le titre de chacune, ses premières lignes et un lien pour l’ouvrir dans votre journal.',
    onThisDayEmailEnable: 'M’envoyer « Ce jour-là » par e-mail',
    onThisDayEmailEnableDescription: 'Désactivé tant que vous ne l’activez pas. Les jours sans entrées passées, rien n’est envoyé.',
    onThisDayEmailPrivacy:
      'L’e-mail est envoyé uniquement à votre adresse vérifiée et peut contenir des entrées privées, jamais plus que leur titre et leurs 200 premiers caractères. Les entrées de la corbeille sont exclues.',
    onThisDayEmailNext: 'Prochain e-mail possible : {date}.',
    onThisDayEmailTurnedOn: 'Les e-mails « Ce jour-là » sont activés.',
    onThisDayEmailTurnedOff: 'Les e-mails « Ce jour-là » sont désactivés.',
    onThisDayEmailSaved: 'Réglages de l’e-mail « Ce jour-là » enregistrés.',
    onThisDayEmailLoadFailed: 'Le réglage de l’e-mail « Ce jour-là » n’a pas pu être chargé.',
    onThisDayEmailSaveFailed: 'Le réglage de l’e-mail « Ce jour-là » n’a pas pu être enregistré.',
    onThisDayUnsubscribed:
      'Vous ne recevrez plus les e-mails « Ce jour-là ». Vous pouvez les réactiver à tout moment dans votre profil.',
  },
  es: {
    onThisDayEmailTitle: 'Un día como hoy por correo',
    onThisDayEmailIntro:
      'Los días en los que escribiste en años anteriores, recibe un correo con esas entradas: el título de cada una, sus primeras líneas y un enlace para abrirla en tu diario.',
    onThisDayEmailEnable: 'Enviarme «Un día como hoy» por correo',
    onThisDayEmailEnableDescription:
      'Desactivado salvo que lo actives. Los días sin entradas pasadas no se envía nada.',
    onThisDayEmailPrivacy:
      'El correo se envía solo a tu dirección verificada y puede incluir entradas privadas, nunca más que su título y sus primeros 200 caracteres. Las entradas de la papelera quedan fuera.',
    onThisDayEmailNext: 'Próximo correo posible: {date}.',
    onThisDayEmailTurnedOn: 'Los correos «Un día como hoy» están activados.',
    onThisDayEmailTurnedOff: 'Los correos «Un día como hoy» están desactivados.',
    onThisDayEmailSaved: 'Ajustes del correo «Un día como hoy» guardados.',
    onThisDayEmailLoadFailed: 'No se pudo cargar el ajuste del correo «Un día como hoy».',
    onThisDayEmailSaveFailed: 'No se pudo guardar el ajuste del correo «Un día como hoy».',
    onThisDayUnsubscribed:
      'Ya no recibirás los correos «Un día como hoy». Puedes volver a activarlos en tu perfil cuando quieras.',
  },
};
