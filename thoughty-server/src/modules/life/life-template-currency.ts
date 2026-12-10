import type { Repository } from 'typeorm';
import type { Setting } from '@/database/entities';
import { LIFE_TEMPLATE_CATALOG, type LifeTemplateLanguage, type LifeTemplateLog, type LocalizedLifeTemplateCatalog } from './life-template-catalog';

/** The writer's currency for amounts (Profile › Life tracking, ADR 0029 › Settings): text such as `€` or `CHF`. */
export const LIFE_CURRENCY_SETTING = 'lifeCurrency';

/** The writer's currency, or null while they have not chosen one (amounts then take their language's money). */
export async function lifeCurrencyOf(settings: Repository<Setting>, userId: number): Promise<string | null> {
  const row = await settings.findOne({ where: { userId, key: LIFE_CURRENCY_SETTING }, select: { value: true } });
  return row?.value.trim() || null;
}

/**
 * The catalogue with its amounts in `currency`: each metric and log field whose unit is the language's money takes it
 * instead. Unchanged when no currency is chosen, or it is the language's own; the catalogue given is not changed.
 */
export function inCurrency(catalog: LocalizedLifeTemplateCatalog, language: LifeTemplateLanguage, currency: string | null): LocalizedLifeTemplateCatalog {
  const money = LIFE_TEMPLATE_CATALOG.units.money?.[language];
  if (!currency || !money || currency === money) return catalog;
  const priced = <T extends { unit: string | null }>(item: T): T => (item.unit === money ? { ...item, unit: currency } : item);
  const log = (each: LifeTemplateLog): LifeTemplateLog => ({ ...each, fields: each.fields.map(priced) });
  return {
    ...catalog,
    areas: catalog.areas.map((area) => ({ ...area, metrics: area.metrics.map(priced), logs: area.logs.map(log) })),
    readyLogs: catalog.readyLogs.map(log),
  };
}
