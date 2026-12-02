import type { Language } from './translations';

/**
 * The opt-in writing reminder email: its Profile section, a diary's own hour in Manage Diaries, and what
 * the unsubscribe page says once it is off.
 */
export type WritingReminderEmailTranslationKey =
  | 'writingReminderEmailTitle'
  | 'writingReminderEmailIntro'
  | 'writingReminderEmailEnable'
  | 'writingReminderEmailEnableDescription'
  | 'writingReminderEmailPrivacy'
  | 'writingReminderEmailNext'
  | 'writingReminderEmailTurnedOn'
  | 'writingReminderEmailTurnedOff'
  | 'writingReminderEmailSaved'
  | 'writingReminderEmailLoadFailed'
  | 'writingReminderEmailSaveFailed'
  | 'writingReminderUnsubscribed'
  | 'diaryReminder'
  | 'diaryReminderProfile'
  | 'diaryReminderHint'
  | 'diaryReminderSummary'
  | 'diaryReminderLoadFailed'
  | 'diaryReminderSaveFailed';

export const writingReminderEmailTranslations: Record<Language, Record<WritingReminderEmailTranslationKey, string>> = {
  en: {
    writingReminderEmailTitle: 'Writing reminder by email',
    writingReminderEmailIntro:
      'Get a short email at the hour you choose on each day you haven’t written yet, with the streak an entry would keep going and a link that opens the composer on the diary you pick.',
    writingReminderEmailEnable: 'Remind me to write by email',
    writingReminderEmailEnableDescription:
      'Off unless you turn it on. A day that already has an entry (in the diary you pick, or in any diary) sends nothing.',
    writingReminderEmailPrivacy:
      'The email goes only to your verified address and holds nothing from your journal: no titles, no text. Quiet mode leaves the streak count out. Entries in the recycle bin don’t count as writing.',
    writingReminderEmailNext: 'Next possible reminder: {date}.',
    writingReminderEmailTurnedOn: 'Writing reminder emails are on.',
    writingReminderEmailTurnedOff: 'Writing reminder emails are off.',
    writingReminderEmailSaved: 'Writing reminder settings saved.',
    writingReminderEmailLoadFailed: 'The writing reminder setting could not be loaded.',
    writingReminderEmailSaveFailed: 'The writing reminder setting could not be saved.',
    writingReminderUnsubscribed:
      'You won’t receive writing reminder emails anymore, from your profile or your diaries. You can turn them back on at any time in your profile or in Manage Diaries.',
    diaryReminder: 'Writing reminder',
    diaryReminderProfile: 'As in Profile',
    diaryReminderHint:
      'Choose an hour to get a reminder email for this diary alone, on each day without an entry in it, opening the composer on it. It replaces the Profile reminder for this diary and uses its time zone.',
    diaryReminderSummary: 'Writing reminder at {time}',
    diaryReminderLoadFailed: 'The diaries’ writing reminders could not be loaded.',
    diaryReminderSaveFailed: 'The diary’s writing reminder could not be saved.',
  },
  fr: {
    writingReminderEmailTitle: 'Rappel d’écriture par e-mail',
    writingReminderEmailIntro:
      'Recevez un court e-mail à l’heure choisie chaque jour où vous n’avez pas encore écrit, avec la série qu’une entrée prolongerait et un lien qui ouvre l’éditeur sur le journal choisi.',
    writingReminderEmailEnable: 'Me rappeler d’écrire par e-mail',
    writingReminderEmailEnableDescription:
      'Désactivé tant que vous ne l’activez pas. Un jour qui a déjà une entrée (dans le journal choisi, ou dans n’importe quel journal) n’envoie rien.',
    writingReminderEmailPrivacy:
      'L’e-mail est envoyé uniquement à votre adresse vérifiée et ne contient rien de votre journal : ni titre, ni texte. Le mode calme retire le nombre de jours de la série. Les entrées de la corbeille ne comptent pas comme écrites.',
    writingReminderEmailNext: 'Prochain rappel possible : {date}.',
    writingReminderEmailTurnedOn: 'Les e-mails de rappel d’écriture sont activés.',
    writingReminderEmailTurnedOff: 'Les e-mails de rappel d’écriture sont désactivés.',
    writingReminderEmailSaved: 'Réglages du rappel d’écriture enregistrés.',
    writingReminderEmailLoadFailed: 'Le réglage du rappel d’écriture n’a pas pu être chargé.',
    writingReminderEmailSaveFailed: 'Le réglage du rappel d’écriture n’a pas pu être enregistré.',
    writingReminderUnsubscribed:
      'Vous ne recevrez plus les e-mails de rappel d’écriture, ni ceux du profil ni ceux de vos journaux. Vous pouvez les réactiver à tout moment dans votre profil ou dans Gérer les journaux.',
    diaryReminder: 'Rappel d’écriture',
    diaryReminderProfile: 'Comme dans le profil',
    diaryReminderHint:
      'Choisissez une heure pour recevoir un e-mail de rappel pour ce seul journal, chaque jour sans entrée dans ce journal, qui ouvre l’éditeur sur lui. Il remplace le rappel du profil pour ce journal et utilise son fuseau horaire.',
    diaryReminderSummary: 'Rappel d’écriture à {time}',
    diaryReminderLoadFailed: 'Les rappels d’écriture des journaux n’ont pas pu être chargés.',
    diaryReminderSaveFailed: 'Le rappel d’écriture du journal n’a pas pu être enregistré.',
  },
  es: {
    writingReminderEmailTitle: 'Recordatorio de escritura por correo',
    writingReminderEmailIntro:
      'Recibe un correo breve a la hora que elijas cada día en que todavía no hayas escrito, con la racha que una entrada mantendría y un enlace que abre el editor en el diario que elijas.',
    writingReminderEmailEnable: 'Recordarme escribir por correo',
    writingReminderEmailEnableDescription:
      'Desactivado salvo que lo actives. Un día que ya tiene una entrada (en el diario que elijas, o en cualquier diario) no envía nada.',
    writingReminderEmailPrivacy:
      'El correo se envía solo a tu dirección verificada y no contiene nada de tu diario: ni títulos ni texto. El modo tranquilo deja fuera el recuento de la racha. Las entradas de la papelera no cuentan como escritura.',
    writingReminderEmailNext: 'Próximo recordatorio posible: {date}.',
    writingReminderEmailTurnedOn: 'Los correos de recordatorio de escritura están activados.',
    writingReminderEmailTurnedOff: 'Los correos de recordatorio de escritura están desactivados.',
    writingReminderEmailSaved: 'Ajustes del recordatorio de escritura guardados.',
    writingReminderEmailLoadFailed: 'No se pudo cargar el ajuste del recordatorio de escritura.',
    writingReminderEmailSaveFailed: 'No se pudo guardar el ajuste del recordatorio de escritura.',
    writingReminderUnsubscribed:
      'Ya no recibirás correos de recordatorio de escritura, ni desde tu perfil ni desde tus diarios. Puedes volver a activarlos cuando quieras en tu perfil o en Gestionar diarios.',
    diaryReminder: 'Recordatorio de escritura',
    diaryReminderProfile: 'Como en el Perfil',
    diaryReminderHint:
      'Elige una hora para recibir un correo de recordatorio solo para este diario, cada día sin una entrada en él, que abre el editor en él. Reemplaza el recordatorio del Perfil para este diario y usa su zona horaria.',
    diaryReminderSummary: 'Recordatorio de escritura a las {time}',
    diaryReminderLoadFailed: 'No se pudieron cargar los recordatorios de escritura de los diarios.',
    diaryReminderSaveFailed: 'No se pudo guardar el recordatorio de escritura del diario.',
  },
};
