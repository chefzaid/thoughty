import type { MemoirQuestionEmail } from '@/modules/auth/services/email.service';
import { resolveEmailLanguage, type EmailLanguage } from '@/modules/opt-in-email/opt-in-email-layout';
import type { MemoirLanguage, MemoirQuestion } from './memoir-questions';

const EMAIL_COPY: Record<EmailLanguage, Omit<MemoirQuestionEmail, 'question' | 'actionUrl'>> = {
  en: {
    subject: 'Your memoir question for this week',
    heading: 'This week’s question for your memoir',
    actionLabel: 'Write my answer',
    footer:
      'You receive this email because you started the guided memoir in Thoughty. ' +
      'Change the day or stop these emails in the Memoir settings.',
  },
  fr: {
    subject: 'Votre question de la semaine pour vos mémoires',
    heading: 'La question de la semaine pour vos mémoires',
    actionLabel: 'Écrire ma réponse',
    footer:
      'Vous recevez cet e-mail car vous avez commencé les mémoires guidées dans Thoughty. ' +
      'Changez le jour ou arrêtez ces e-mails dans les réglages de Mémoires.',
  },
  es: {
    subject: 'Tu pregunta de memorias de esta semana',
    heading: 'La pregunta de esta semana para tus memorias',
    actionLabel: 'Escribir mi respuesta',
    footer:
      'Recibes este correo porque empezaste las memorias guiadas en Thoughty. ' +
      'Cambia el día o deja de recibir estos correos en los ajustes de las memorias.',
  },
};

export function buildMemoirQuestionEmail(
  question: MemoirQuestion,
  language: MemoirLanguage,
  frontendUrl: string,
): MemoirQuestionEmail {
  const actionUrl = new URL('/memoir', frontendUrl);
  actionUrl.searchParams.set('question', question.id);

  // The email, its question included, is in the writer's language (English for anything but French and Spanish)
  const emailLanguage = resolveEmailLanguage(language);
  return {
    ...EMAIL_COPY[emailLanguage],
    question: question.text[emailLanguage],
    actionUrl: actionUrl.toString(),
  };
}
