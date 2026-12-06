import { escapeHtml } from '@/common/utils';
import type { RenderedEmail } from '@/modules/auth/services/email.service';
import {
  COMMON_EMAIL_COPY,
  type EmailLanguage,
  oneClickUnsubscribeHeaders,
  renderEmailDocument,
  renderEmailText,
} from '@/modules/opt-in-email/opt-in-email-layout';
import type { PushNotificationPayload } from '@/modules/push-notifications';

/** What a check-in reminder says beyond its fixed words: how many values the periods ending today still wait for. */
export interface CheckInReminder {
  due: number;
}

/** The app path the reminder opens: the check-in screen. */
export const CHECK_IN_PATH = '/life/check-in';

interface ReminderCopy {
  subject: string;
  heading: string;
  intro: string;
  /** `count` is already formatted in the writer's language. */
  due: (count: string, value: number) => string;
  open: string;
  footer: string;
}

const COPY: Record<EmailLanguage, ReminderCopy> = {
  en: {
    subject: 'Your Life tracking check-in',
    heading: 'Time for your check-in',
    intro: 'A period you track ends today. Fill in your ratings and values in one place while the day is still fresh.',
    due: (count, value) => `${count} ${value === 1 ? 'value is' : 'values are'} still to fill in.`,
    open: 'Open the check-in',
    footer:
      'You receive this email because you turned on the check-in reminder in Life tracking. ' +
      'It only comes on a day a period you track ends without its values. Change the hour or turn it off there.',
  },
  fr: {
    subject: 'Votre point de suivi de vie',
    heading: 'L’heure de votre point',
    intro: 'Une période que vous suivez se termine aujourd’hui. Remplissez vos notes et vos valeurs au même endroit tant que la journée est fraîche.',
    due: (count, value) => `${count} ${value < 2 ? 'valeur reste' : 'valeurs restent'} à remplir.`,
    open: 'Ouvrir le point',
    footer:
      'Vous recevez cet e-mail car vous avez activé le rappel du point dans le suivi de vie. ' +
      'Il n’arrive qu’un jour où une période suivie se termine sans ses valeurs. Vous pouvez y changer l’heure ou le désactiver.',
  },
  es: {
    subject: 'Tu repaso del seguimiento vital',
    heading: 'Hora de tu repaso',
    intro: 'Hoy termina un periodo que sigues. Rellena tus puntuaciones y valores en un solo lugar mientras el día está fresco.',
    due: (count, value) => `${value === 1 ? 'Queda' : 'Quedan'} ${count} ${value === 1 ? 'valor' : 'valores'} por rellenar.`,
    open: 'Abrir el repaso',
    footer:
      'Recibes este correo porque activaste el recordatorio del repaso en el seguimiento vital. ' +
      'Solo llega un día en que termina un periodo que sigues sin sus valores. Allí puedes cambiar la hora o desactivarlo.',
  },
};

/** How many values are still due, in the writer's language; none in quiet mode, which leaves counts out. */
export function checkInDueLine(language: EmailLanguage, due: number, quietMode = false): string | null {
  return quietMode ? null : COPY[language].due(new Intl.NumberFormat(language).format(due), due);
}

/** The reminder as a notification: its heading, and the count (or its intro in quiet mode), opening the check-in. */
export function buildCheckInReminderPush(reminder: CheckInReminder, context: { language: EmailLanguage; quietMode: boolean }): PushNotificationPayload {
  const copy = COPY[context.language];
  return {
    title: copy.heading,
    body: checkInDueLine(context.language, reminder.due, context.quietMode) ?? copy.intro,
    url: CHECK_IN_PATH,
    tag: 'life-check-in',
  };
}

export interface CheckInReminderEmailInput {
  language: EmailLanguage;
  quietMode?: boolean;
  reminder: CheckInReminder;
  frontendUrl: string;
  unsubscribeUrl: string;
  oneClickUnsubscribeUrl: string;
}

/**
 * The check-in reminder email: a nudge that a tracked period ends today, how many values wait (left out in quiet mode),
 * and a link to the check-in. It holds no value, name of a metric or anything else the writer recorded.
 */
export function buildCheckInReminderEmail(input: CheckInReminderEmailInput): RenderedEmail {
  const { language } = input;
  const copy = COPY[language];
  const openUrl = new URL(CHECK_IN_PATH, input.frontendUrl).toString();
  const due = checkInDueLine(language, input.reminder.due, input.quietMode);
  const frame = {
    heading: copy.heading,
    intro: copy.intro,
    footer: copy.footer,
    unsubscribeLabel: COMMON_EMAIL_COPY[language].unsubscribe,
    unsubscribeUrl: input.unsubscribeUrl,
  };
  const dueHtml = due ? `
      <p style="color: #1a1a1a; font-size: 16px; line-height: 1.5; margin: 0 0 16px;">${escapeHtml(due)}</p>` : '';
  const bodyHtml = `${dueHtml}
      <p style="margin: 0 0 16px;"><a href="${escapeHtml(openUrl)}" style="background-color: #4338ca; border-radius: 6px; color: #ffffff; display: inline-block; font-size: 16px; padding: 10px 18px; text-decoration: none;">${escapeHtml(copy.open)}</a></p>`;
  return {
    subject: copy.subject,
    html: renderEmailDocument({ ...frame, language, subject: copy.subject, bodyHtml }),
    text: renderEmailText(frame, [...(due ? [due] : []), `${copy.open}: ${openUrl}`]),
    headers: oneClickUnsubscribeHeaders(input.oneClickUnsubscribeUrl),
  };
}
