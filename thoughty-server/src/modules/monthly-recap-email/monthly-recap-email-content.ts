import type { RenderedEmail } from '@/modules/auth/services/email.service';
import {
  buildEntryCard,
  COMMON_EMAIL_COPY,
  type EmailLanguage,
  entryCardText,
  oneClickUnsubscribeHeaders,
  renderEmailDocument,
  renderEmailText,
  renderEntryCardHtml,
} from '@/modules/opt-in-email/opt-in-email-layout';
import {
  emailHeading2Html,
  linesSectionText,
  quietSummaryLines,
  renderLinesSectionHtml,
  renderLinkParagraphHtml,
  summaryCountLines,
  summaryTagAndMoodLines,
  yearReviewUrl,
} from '@/modules/opt-in-email/writing-summary-lines';
import type { LifeMonthLog, LifeMonthScores } from '@/modules/life/life-month';
import type { MonthlyRecap } from './monthly-recap.service';

interface RecapCopy {
  subject: (month: string) => string;
  intro: (month: string) => string;
  quiet: (month: string) => string;
  numbersHeading: string;
  /** The heading in quiet mode, which leaves out every count. */
  quietHeading: string;
  memoryHeading: (monthOfYear: string) => string;
  review: (year: number) => string;
  /** The heading of the month's log items, while Life tracking is on. */
  lifeHeading: string;
  /** The heading of the month's Life tracking area scores (outside quiet mode). */
  lifeScoresHeading: string;
  lifeScoreLine: (score: string) => string;
  areaScoreLine: (name: string, score: string) => string;
  /** How many more items a log held than it names. */
  more: (count: number) => string;
  footer: string;
}

/** French elides "de" before a vowel: "d’octobre", but "de mars". */
const frenchOf = (text: string) => (/^[aeiouéâ]/i.test(text) ? `d’${text}` : `de ${text}`);

const COPY: Record<EmailLanguage, RecapCopy> = {
  en: {
    subject: (month) => `Your ${month} in your journal`,
    intro: (month) => `A look back at what you wrote in ${month}.`,
    quiet: (month) => `You didn’t write in ${month}. Here is a memory from an earlier year instead.`,
    numbersHeading: 'Your month in numbers',
    quietHeading: 'Your month',
    memoryHeading: (monthOfYear) => `A memory from ${monthOfYear}`,
    review: (year) => `See your ${year} in review`,
    lifeHeading: 'In your logs',
    lifeScoresHeading: 'Life tracking scores',
    lifeScoreLine: (score) => `Life score: ${score} out of 10`,
    areaScoreLine: (name, score) => `${name}: ${score} out of 10`,
    more: (count) => `and ${count} more`,
    footer:
      'You receive this email because you turned on the monthly recap email in your Thoughty profile. ' +
      'Change the hour or the diary there.',
  },
  fr: {
    subject: (month) => `Votre mois dans votre journal : ${month}`,
    intro: (month) => `Un regard sur ce que vous avez écrit en ${month}.`,
    quiet: (month) => `Vous n’avez pas écrit en ${month}. Voici plutôt un souvenir d’une année passée.`,
    numbersHeading: 'Votre mois en chiffres',
    quietHeading: 'Votre mois',
    memoryHeading: (monthOfYear) => `Un souvenir ${frenchOf(monthOfYear)}`,
    review: (year) => `Voir votre année ${year}`,
    lifeHeading: 'Dans vos carnets',
    lifeScoresHeading: 'Scores du suivi de vie',
    lifeScoreLine: (score) => `Score de vie : ${score} sur 10`,
    areaScoreLine: (name, score) => `${name} : ${score} sur 10`,
    more: (count) => `et ${count} de plus`,
    footer:
      'Vous recevez cet e-mail car vous avez activé le bilan mensuel par e-mail dans votre profil Thoughty. ' +
      'Vous pouvez y changer l’heure ou le journal.',
  },
  es: {
    subject: (month) => `Tu mes en tu diario: ${month}`,
    intro: (month) => `Un repaso de lo que escribiste en ${month}.`,
    quiet: (month) => `No escribiste en ${month}. Aquí tienes, en cambio, un recuerdo de un año anterior.`,
    numbersHeading: 'Tu mes en cifras',
    quietHeading: 'Tu mes',
    memoryHeading: (monthOfYear) => `Un recuerdo de ${monthOfYear}`,
    review: (year) => `Ver el resumen de tu año ${year}`,
    lifeHeading: 'En tus registros',
    lifeScoresHeading: 'Puntuaciones del seguimiento vital',
    lifeScoreLine: (score) => `Puntuación vital: ${score} sobre 10`,
    areaScoreLine: (name, score) => `${name}: ${score} sobre 10`,
    more: (count) => `y ${count} más`,
    footer:
      'Recibes este correo porque activaste el correo de resumen mensual en tu perfil de Thoughty. ' +
      'Allí puedes cambiar la hora o el diario.',
  },
};

export interface MonthlyRecapEmailInput {
  language: EmailLanguage;
  /** Quiet mode: the month's tags and mood without any count. */
  quietMode?: boolean;
  recap: MonthlyRecap;
  frontendUrl: string;
  unsubscribeUrl: string;
  /** The one-click (RFC 8058) unsubscribe address that mail apps post to. */
  oneClickUnsubscribeUrl: string;
}

function formatMonth(year: number, month: number, language: EmailLanguage): string {
  return new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1)));
}

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** A log's line: its icon and name, then the first items' titles, and in numbers mode how many more it held. */
function lifeLogLine(log: LifeMonthLog, copy: RecapCopy, quietMode: boolean): string {
  const more = !quietMode && log.count > log.titles.length ? `, ${copy.more(log.count - log.titles.length)}` : '';
  return `${[log.logIcon, log.logName].filter(Boolean).join(' ')}: ${log.titles.join(', ')}${more}`;
}

/** The month's weighted life score and each non-sensitive area's score, left out in quiet mode. */
function lifeScoreLines(scores: LifeMonthScores | null | undefined, language: EmailLanguage, copy: RecapCopy, quietMode: boolean): string[] {
  if (quietMode || !scores || scores.areas.length === 0) return [];
  const format = new Intl.NumberFormat(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const lines: string[] = [];
  if (scores.life !== null) lines.push(copy.lifeScoreLine(format.format(scores.life)));
  for (const area of scores.areas) {
    lines.push(copy.areaScoreLine([area.areaIcon, area.areaName].filter(Boolean).join(' '), format.format(area.score)));
  }
  return lines;
}

/**
 * The monthly recap: how much the writer wrote in the month just ended (entries, words, writing days, top
 * tags, and the moods they recorded, without AI), one memory of that calendar month from an earlier year
 * (its title, at most 200 characters of plain text and a permalink), and a link to the year in review.
 * In quiet mode the month is told without numbers: only its top tags by name and its mood in words. While Life
 * tracking is on, the month's log items follow, each log with its first titles (and how many more, outside quiet mode).
 */
export function buildMonthlyRecapEmail(input: MonthlyRecapEmailInput): RenderedEmail {
  const { recap, language } = input;
  const copy = COPY[language];
  const month = formatMonth(recap.year, recap.month, language);
  const lines = input.quietMode
    ? quietSummaryLines(recap, language)
    : [...summaryCountLines(recap, language), ...summaryTagAndMoodLines(recap, language)];
  const linesHeading = input.quietMode ? copy.quietHeading : copy.numbersHeading;
  const memory = recap.memory ? buildEntryCard(recap.memory, language, input.frontendUrl) : null;
  const memoryHeading = recap.memory
    ? copy.memoryHeading(formatMonth(Number(recap.memory.entry.date.slice(0, 4)), recap.month, language))
    : '';
  const lifeScoreSummaryLines = lifeScoreLines(recap.lifeScores, language, copy, input.quietMode === true);
  const lifeLines = (recap.lifeLogs ?? []).map((log) => lifeLogLine(log, copy, input.quietMode === true));
  const reviewUrl = yearReviewUrl(input.frontendUrl, recap.year, recap.diaryId);
  const reviewLabel = copy.review(recap.year);

  const frame = {
    heading: capitalize(month),
    intro: recap.entries > 0 ? copy.intro(month) : copy.quiet(month),
    footer: copy.footer,
    unsubscribeLabel: COMMON_EMAIL_COPY[language].unsubscribe,
    unsubscribeUrl: input.unsubscribeUrl,
  };
  const numbersHtml = renderLinesSectionHtml(linesHeading, lines);
  const memoryHtml = memory
    ? `
      <section style="border-top: 1px solid #ddd; padding: 16px 0 0;">
        ${emailHeading2Html(memoryHeading)}${renderEntryCardHtml(memory, 3)}
      </section>`
    : '';
  const lifeScoresHtml = lifeScoreSummaryLines.length > 0 ? renderLinesSectionHtml(copy.lifeScoresHeading, lifeScoreSummaryLines) : '';
  const lifeHtml = lifeLines.length > 0 ? renderLinesSectionHtml(copy.lifeHeading, lifeLines) : '';
  const reviewHtml = renderLinkParagraphHtml(reviewLabel, reviewUrl);

  const sections = [
    ...linesSectionText(linesHeading, lines),
    ...(memory ? [`${memoryHeading}\n\n${entryCardText(memory)}`] : []),
    ...(lifeScoreSummaryLines.length > 0 ? linesSectionText(copy.lifeScoresHeading, lifeScoreSummaryLines) : []),
    ...(lifeLines.length > 0 ? linesSectionText(copy.lifeHeading, lifeLines) : []),
    `${reviewLabel}: ${reviewUrl}`,
  ];

  const subject = copy.subject(month);
  return {
    subject,
    html: renderEmailDocument({ ...frame, language, subject, bodyHtml: numbersHtml + memoryHtml + lifeScoresHtml + lifeHtml + reviewHtml }),
    text: renderEmailText(frame, sections),
    headers: oneClickUnsubscribeHeaders(input.oneClickUnsubscribeUrl),
  };
}
