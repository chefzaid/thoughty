import type { Language } from './translations';

/** What the opt-in emails' Profile sections share, and the unsubscribe page their links open. */
export type OptInEmailTranslationKey =
  | 'optInEmailHour'
  | 'optInEmailDiary'
  | 'optInEmailAllDiaries'
  | 'optInEmailUnavailable'
  | 'optInEmailLoading'
  | 'emailUnsubscribeTitle'
  | 'emailUnsubscribing'
  | 'emailUnsubscribeMissing'
  | 'emailUnsubscribeFailed';

export const optInEmailTranslations: Record<Language, Record<OptInEmailTranslationKey, string>> = {
  en: {
    optInEmailHour: 'Delivery time',
    optInEmailDiary: 'Diary',
    optInEmailAllDiaries: 'All diaries',
    optInEmailUnavailable:
      'Verify your email address to get these emails.',
    optInEmailLoading: 'Loading the email setting…',
    emailUnsubscribeTitle: 'Unsubscribe',
    emailUnsubscribing: 'Turning off these emails…',
    emailUnsubscribeMissing: 'This unsubscribe link is incomplete. Open the link from the email again.',
    emailUnsubscribeFailed: 'The emails could not be turned off. Please try again.',
  },
  fr: {
    optInEmailHour: 'Heure d’envoi',
    optInEmailDiary: 'Journal',
    optInEmailAllDiaries: 'Tous les journaux',
    optInEmailUnavailable:
      'Vérifiez votre adresse e-mail pour recevoir ces e-mails.',
    optInEmailLoading: 'Chargement du réglage de l’e-mail…',
    emailUnsubscribeTitle: 'Désabonnement',
    emailUnsubscribing: 'Désactivation de ces e-mails…',
    emailUnsubscribeMissing: 'Ce lien de désabonnement est incomplet. Rouvrez le lien depuis l’e-mail.',
    emailUnsubscribeFailed: 'Les e-mails n’ont pas pu être désactivés. Veuillez réessayer.',
  },
  es: {
    optInEmailHour: 'Hora de envío',
    optInEmailDiary: 'Diario',
    optInEmailAllDiaries: 'Todos los diarios',
    optInEmailUnavailable:
      'Verifica tu dirección de correo para recibir estos correos.',
    optInEmailLoading: 'Cargando el ajuste del correo…',
    emailUnsubscribeTitle: 'Darse de baja',
    emailUnsubscribing: 'Desactivando estos correos…',
    emailUnsubscribeMissing: 'Este enlace para darse de baja está incompleto. Vuelve a abrir el enlace del correo.',
    emailUnsubscribeFailed: 'No se pudieron desactivar los correos. Vuelve a intentarlo.',
  },
};
