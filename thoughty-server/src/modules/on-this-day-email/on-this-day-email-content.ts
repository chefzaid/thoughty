import type { RenderedEmail } from '@/modules/auth/services/email.service';
import type { OnThisDayEntry } from '@/modules/entries';
import type { LifeOnThisDayItem } from '@/modules/life/life-on-this-day';
import {
  buildEntryCard,
  COMMON_EMAIL_COPY,
  type EmailLanguage,
  ENTRY_EXCERPT_LENGTH,
  entryCardText,
  formatLocalDay,
  oneClickUnsubscribeHeaders,
  renderEmailDocument,
  renderEmailText,
  renderEntryCardHtml,
  resolveEmailLanguage,
} from '@/modules/opt-in-email/opt-in-email-layout';
import { linesSectionText, renderLinesSectionHtml } from '@/modules/opt-in-email/writing-summary-lines';

export type OnThisDayLanguage = EmailLanguage;
export const resolveOnThisDayLanguage = resolveEmailLanguage;

/** Characters of an entry's text the email shows at most, after its title. */
export const ON_THIS_DAY_EXCERPT_LENGTH = ENTRY_EXCERPT_LENGTH;

interface EmailCopy {
  subject: string;
  heading: string;
  intro: (date: string) => string;
  /** The intro of a day with log items and no entry. */
  lifeIntro: (date: string) => string;
  lifeHeading: string;
  /** Two days of an item that lasted. */
  days: (first: string, last: string) => string;
  footer: string;
}

const COPY: Record<OnThisDayLanguage, EmailCopy> = {
  en: {
    subject: 'On this day in your journal',
    heading: 'On this day',
    intro: (date) => `What you wrote on ${date} in years past.`,
    lifeIntro: (date) => `What your logs held on ${date} in years past.`,
    lifeHeading: 'In your logs',
    days: (first, last) => `${first} to ${last}`,
    footer:
      'You receive this email because you turned on “On this day” emails in your Thoughty profile. ' +
      'Change the hour or the diary there.',
  },
  fr: {
    subject: 'Ce jour-là dans votre journal',
    heading: 'Ce jour-là',
    intro: (date) => `Ce que vous avez écrit un ${date}, les années passées.`,
    lifeIntro: (date) => `Ce que vos carnets contenaient un ${date}, les années passées.`,
    lifeHeading: 'Dans vos carnets',
    days: (first, last) => `du ${first} au ${last}`,
    footer:
      'Vous recevez cet e-mail car vous avez activé les e-mails « Ce jour-là » dans votre profil Thoughty. ' +
      'Vous pouvez y changer l’heure ou le journal.',
  },
  es: {
    subject: 'Un día como hoy en tu diario',
    heading: 'Un día como hoy',
    intro: (date) => `Lo que escribiste un ${date} en años pasados.`,
    lifeIntro: (date) => `Lo que tenían tus registros un ${date} en años pasados.`,
    lifeHeading: 'En tus registros',
    days: (first, last) => `del ${first} al ${last}`,
    footer:
      'Recibes este correo porque activaste los correos «Un día como hoy» en tu perfil de Thoughty. ' +
      'Allí puedes cambiar la hora o el diario.',
  },
};

export interface OnThisDayEmailInput {
  language: OnThisDayLanguage;
  /** The writer's local day the email is for (YYYY-MM-DD). */
  localDate: string;
  entries: OnThisDayEntry[];
  /** The log items of the day in earlier years, while Life tracking is on; none otherwise. */
  lifeItems?: LifeOnThisDayItem[];
  frontendUrl: string;
  unsubscribeUrl: string;
  /** The one-click (RFC 8058) unsubscribe address that mail apps post to. */
  oneClickUnsubscribeUrl: string;
}

/** A log item in one line: how long ago, its title, its log, and its days ("1 year ago: Lisbon, Trips, 8 to 14 December 2025"). */
function lifeItemLine(item: LifeOnThisDayItem, language: OnThisDayLanguage): string {
  const first = formatLocalDay(item.occurredOn, language, true);
  const days = item.endedOn && item.endedOn !== item.occurredOn ? COPY[language].days(first, formatLocalDay(item.endedOn, language, true)) : first;
  return `${COMMON_EMAIL_COPY[language].yearsAgo(item.yearsAgo)}: ${item.title}, ${[item.logIcon, item.logName].filter(Boolean).join(' ')}, ${days}`;
}

/**
 * The "On this day" email: for each past entry its title, at most the first 200 characters of its text
 * as plain text, how long ago it was written, and a link to open it in the journal; then, while Life tracking
 * is on, the log items of the day in earlier years by title, log and days. Nothing more of the entries or the
 * items leaves the app. The footer says why it arrives and links to a one-click unsubscribe.
 */
export function buildOnThisDayEmail(input: OnThisDayEmailInput): RenderedEmail {
  const copy = COPY[input.language];
  const cards = input.entries.map((entry) => buildEntryCard(entry, input.language, input.frontendUrl));
  const lifeLines = (input.lifeItems ?? []).map((item) => lifeItemLine(item, input.language));
  const date = formatLocalDay(input.localDate, input.language, false);
  const frame = {
    heading: copy.heading,
    intro: cards.length === 0 && lifeLines.length > 0 ? copy.lifeIntro(date) : copy.intro(date),
    footer: copy.footer,
    unsubscribeLabel: COMMON_EMAIL_COPY[input.language].unsubscribe,
    unsubscribeUrl: input.unsubscribeUrl,
  };

  return {
    subject: copy.subject,
    html: renderEmailDocument({
      ...frame,
      language: input.language,
      subject: copy.subject,
      bodyHtml: cards.map((card) => renderEntryCardHtml(card)).join('') + renderLinesSectionHtml(copy.lifeHeading, lifeLines),
    }),
    text: renderEmailText(frame, [...cards.map(entryCardText), ...linesSectionText(copy.lifeHeading, lifeLines)]),
    headers: oneClickUnsubscribeHeaders(input.oneClickUnsubscribeUrl),
  };
}
