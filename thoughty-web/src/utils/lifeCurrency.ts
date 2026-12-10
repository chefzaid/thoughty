/**
 * The writer's currency for Life tracking amounts (Profile › Life tracking, ADR 0029 › Settings): text such as `€`,
 * `$` or `CHF`, saved as the `lifeCurrency` setting. New amount fields start with it; the templates use it on the
 * server. Unchosen, an amount starts with the language's money: dollars in English, euros otherwise. The app keeps the
 * one in use here, set by the signed-in layout from the settings.
 */

/** The currencies the setting offers to pick from; any other short text may be typed. */
export const LIFE_CURRENCY_SUGGESTIONS = ['€', '$', '£', '¥', '₹', 'CHF', 'C$', 'A$', 'R$', 'kr', 'zł', 'MAD'] as const;
/** The longest currency the setting takes, as the server checks it. */
export const LIFE_CURRENCY_MAX_LENGTH = 8;

let current: string | null = null;

/** Keeps the writer's chosen currency in use, none when empty. */
export function setLifeCurrency(currency: string | null | undefined): void {
  current = currency?.trim() || null;
}

/** The currency an amount starts with: the writer's, else the language's money. */
export const lifeCurrency = (language: string): string => current ?? (language === 'en' ? '$' : '€');

/** Whether text can be saved as the currency: empty (none chosen), or up to eight characters without spaces. */
export const isLifeCurrency = (text: string): boolean => text.length <= LIFE_CURRENCY_MAX_LENGTH && !/\s/u.test(text);
