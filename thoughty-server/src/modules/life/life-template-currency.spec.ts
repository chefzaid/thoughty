import { localizeLifeTemplates } from './life-template-catalog';
import { inCurrency, lifeCurrencyOf, LIFE_CURRENCY_SETTING } from './life-template-currency';

describe('the templates in the writer’s currency', () => {
  const french = localizeLifeTemplates('fr');
  const finances = (catalog: typeof french) => catalog.areas.find((area) => area.key === 'finances')!;

  it('puts every amount of the catalogue in the chosen currency, and leaves the rest and the catalogue given as they are', () => {
    const priced = inCurrency(french, 'fr', 'CHF');

    expect(finances(priced).metrics.find((metric) => metric.key === 'income')).toMatchObject({ unit: 'CHF' });
    const cost = priced.readyLogs.flatMap((log) => log.fields).filter((field) => field.type === 'money');
    expect(cost.length).toBeGreaterThan(0);
    expect(cost.every((field) => field.unit === 'CHF')).toBe(true);
    expect(priced.areas.flatMap((area) => area.metrics).filter((metric) => metric.unit === 'CHF').length).toBe(french.areas.flatMap((area) => area.metrics).filter((metric) => metric.unit === '€').length);
    expect(priced.areas.flatMap((area) => area.metrics).some((metric) => metric.type === 'duration' && metric.unit === 'CHF')).toBe(false);
    expect(finances(french).metrics.find((metric) => metric.key === 'income')).toMatchObject({ unit: '€' });
  });

  it('keeps the catalogue itself when no currency is chosen or it is the language’s own', () => {
    expect(inCurrency(french, 'fr', null)).toBe(french);
    expect(inCurrency(french, 'fr', '€')).toBe(french);
  });

  it('reads the writer’s currency, trimmed, or none', async () => {
    const settings = { findOne: jest.fn().mockResolvedValueOnce({ value: ' £ ' }).mockResolvedValueOnce({ value: '' }).mockResolvedValueOnce(null) };

    await expect(lifeCurrencyOf(settings as never, 7)).resolves.toBe('£');
    await expect(lifeCurrencyOf(settings as never, 7)).resolves.toBeNull();
    await expect(lifeCurrencyOf(settings as never, 7)).resolves.toBeNull();
    expect(settings.findOne).toHaveBeenCalledWith({ where: { userId: 7, key: LIFE_CURRENCY_SETTING }, select: { value: true } });
  });
});
