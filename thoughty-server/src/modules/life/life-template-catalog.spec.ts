import { BadRequestException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  LIFE_AREA_DESCRIPTION_MAX_LENGTH,
  LIFE_AREA_ICON_MAX_LENGTH,
  LIFE_AREA_NAME_MAX_LENGTH,
  LIFE_METRIC_API_FREQUENCIES,
  LIFE_METRIC_API_TYPES,
  LIFE_METRIC_HELP_MAX_LENGTH,
  LIFE_METRIC_LABEL_MAX_LENGTH,
  LIFE_SCALE_NAME_MAX_LENGTH,
  LIFE_METRIC_LIMIT,
  LIFE_METRIC_NAME_MAX_LENGTH,
  LIFE_METRIC_UNIT_MAX_LENGTH,
  LIFE_SUB_AREA_LIMIT,
  LIFE_LOG_FIELD_API_TYPES,
  LIFE_LOG_FIELD_LIMIT,
  LIFE_LOG_ICON_MAX_LENGTH,
  LIFE_LOG_LIMIT,
  LIFE_LOG_NAME_MAX_LENGTH,
} from './dto';
import { COLOR_PATTERN } from './dto/life-text';
import { checkLifeFormula, lifeFormulaFromNames, parseLifeFormula } from './life-formula';
import { resolveFieldDefinition } from './life-log-fields';
import { resolveDefinition } from './life-metric-definition';
import { canBePlanned } from './life-metric-plan';
import {
  chooseLifeTemplateAreas,
  LIFE_TEMPLATE_CATALOG,
  LIFE_TEMPLATE_LANGUAGES,
  lifeTemplateChoices,
  localizeLifeTemplates,
  type LifeTemplateCatalog,
} from './life-template-catalog';

const unique = (items: readonly string[]) => new Set(items.map((item) => item.toLowerCase())).size === items.length;

describe('the setup templates document', () => {
  const catalog: LifeTemplateCatalog = LIFE_TEMPLATE_CATALOG;

  it('has a version and the eleven areas of the example, each with a unique key', () => {
    expect(catalog.version).toBeGreaterThanOrEqual(4);
    expect(catalog.areas.map((area) => area.key)).toEqual(['life', 'health', 'work', 'passions', 'socials', 'workout', 'finances', 'assets', 'travels', 'activities', 'goods']);
    expect(unique(catalog.templates.map((template) => template.key))).toBe(true);
  });

  it('gives every scale a name and one label per value, within the limits, in every language, each name once', () => {
    for (const language of LIFE_TEMPLATE_LANGUAGES) {
      const names = Object.values(catalog.scales).map((scale) => scale.name[language].toLowerCase());
      expect(unique(names)).toBe(true);
      expect(names.every((name) => name.length > 0 && name.length <= LIFE_SCALE_NAME_MAX_LENGTH)).toBe(true);
    }
    for (const scale of Object.values(catalog.scales)) {
      for (const language of LIFE_TEMPLATE_LANGUAGES) {
        expect(scale.labels[language]).toHaveLength(scale.max - scale.min + 1);
        expect(scale.labels[language].every((label) => label.length > 0 && label.length <= LIFE_METRIC_LABEL_MAX_LENGTH)).toBe(true);
      }
    }
  });

  it.each(LIFE_TEMPLATE_LANGUAGES)('writes every area and metric in %s, within the API’s limits, each name once', (language) => {
    const { areas } = localizeLifeTemplates(language);
    expect(unique(areas.map((area) => area.name))).toBe(true);
    for (const area of areas) {
      expect(area.name.length).toBeGreaterThan(0);
      expect(area.name.length).toBeLessThanOrEqual(LIFE_AREA_NAME_MAX_LENGTH);
      expect(area.description.length).toBeLessThanOrEqual(LIFE_AREA_DESCRIPTION_MAX_LENGTH);
      expect(area.icon.length).toBeLessThanOrEqual(LIFE_AREA_ICON_MAX_LENGTH);
      expect(area.color).toMatch(COLOR_PATTERN);
      expect(area.subAreas.length).toBeLessThanOrEqual(LIFE_SUB_AREA_LIMIT);
      expect(area.metrics.length).toBeLessThanOrEqual(LIFE_METRIC_LIMIT);
      expect(unique(area.subAreas.map((subArea) => subArea.name))).toBe(true);
      expect(unique(area.metrics.map((metric) => metric.name))).toBe(true);
      expect(unique(area.metrics.map((metric) => metric.key))).toBe(true);
      for (const subArea of area.subAreas) {
        expect(subArea.name.length).toBeLessThanOrEqual(LIFE_AREA_NAME_MAX_LENGTH);
        expect(area.metrics.some((metric) => metric.subArea === subArea.key)).toBe(true);
      }
      for (const metric of area.metrics) {
        expect(metric.name.length).toBeGreaterThan(0);
        expect(metric.name.length).toBeLessThanOrEqual(LIFE_METRIC_NAME_MAX_LENGTH);
        expect((metric.helpText ?? '').length).toBeLessThanOrEqual(LIFE_METRIC_HELP_MAX_LENGTH);
        expect((metric.unit ?? '').length).toBeLessThanOrEqual(LIFE_METRIC_UNIT_MAX_LENGTH);
        expect(LIFE_METRIC_API_TYPES).toContain(metric.type);
        expect(LIFE_METRIC_API_FREQUENCIES).toContain(metric.frequency);
        if (metric.subArea !== null) expect(area.subAreas.map((subArea) => subArea.key)).toContain(metric.subArea);
        // A typical week plans only a daily yes or no or a count of days (slice 12)
        if (metric.plannedDays.length > 0) expect(canBePlanned(metric.type, metric.frequency)).toBe(true);
        // Each definition is one the API takes as it is
        expect(resolveDefinition(null, { ...metric, labels: metric.labels })).toEqual({
          type: metric.type, minValue: metric.minValue, maxValue: metric.maxValue, unit: metric.unit, labels: metric.labels,
        });
      }
      expect(area.metrics.length + area.logs.length).toBeGreaterThan(0);
      expect(area.logs.length).toBeLessThanOrEqual(LIFE_LOG_LIMIT);
      expect(unique(area.logs.map((log) => log.name))).toBe(true);
      expect(unique(area.logs.map((log) => log.key))).toBe(true);
      for (const log of area.logs) {
        expect(log.name.length).toBeGreaterThan(0);
        expect(log.name.length).toBeLessThanOrEqual(LIFE_LOG_NAME_MAX_LENGTH);
        expect(log.icon.length).toBeLessThanOrEqual(LIFE_LOG_ICON_MAX_LENGTH);
        expect(log.fields.length).toBeLessThanOrEqual(LIFE_LOG_FIELD_LIMIT);
        expect(unique(log.fields.map((field) => field.name))).toBe(true);
        expect(unique(log.fields.map((field) => field.key))).toBe(true);
        for (const field of log.fields) {
          expect(field.name.length).toBeGreaterThan(0);
          expect(field.name.length).toBeLessThanOrEqual(LIFE_LOG_NAME_MAX_LENGTH);
          expect((field.unit ?? '').length).toBeLessThanOrEqual(LIFE_METRIC_UNIT_MAX_LENGTH);
          expect(LIFE_LOG_FIELD_API_TYPES).toContain(field.type);
          // Each field is one the API takes as it is
          expect(resolveFieldDefinition(null, field)).toEqual({ type: field.type, minValue: field.minValue, maxValue: field.maxValue, unit: field.unit, labels: field.labels });
        }
      }
    }
  });

  it.each(LIFE_TEMPLATE_LANGUAGES)('writes each formula in %s with the names of metrics of its area, one the API takes', (language) => {
    const formulas = localizeLifeTemplates(language).areas.flatMap((area) => area.metrics.filter((metric) => metric.type === 'formula').map((metric) => ({ area, metric })));
    expect(formulas.map(({ metric }) => metric.key)).toEqual(['lean-mass', 'weight-change', 'fat-mass', 'fat-change', 'lean-change', 'savings-rate', 'yearly-savings', 'net-worth']);
    for (const { area, metric } of formulas) {
      const ids = new Map(area.metrics.map((input, index) => [input.name.toLowerCase(), index + 1]));
      const stored = lifeFormulaFromNames(metric.formula!, (name) => ids.get(name.toLowerCase()));
      expect(stored).not.toContain('{0}');
      const inputs = new Map(area.metrics.map((input, index) => [index + 1, input]));
      expect(() => checkLifeFormula(parseLifeFormula(stored), metric.frequency, inputs)).not.toThrow();
      expect(metric.inputs.every((key) => area.metrics.some((input) => input.key === key && input.type !== 'formula'))).toBe(true);
    }
  });

  it.each(LIFE_TEMPLATE_LANGUAGES)('feeds each log metric in %s from a log of the catalogue, summing a number or an amount field of it', (language) => {
    const localized = localizeLifeTemplates(language).areas;
    const fed = localized.flatMap((area) => area.metrics.filter((metric) => metric.type === 'log'));
    expect(fed.map((metric) => metric.key)).toEqual(['travel-spending', 'goods']);
    for (const metric of fed) {
      const log = localized.find((area) => area.name === metric.log?.area)?.logs.find((each) => each.name === metric.log?.log);
      expect(log).toBeDefined();
      expect(['number', 'money']).toContain(log!.fields.find((field) => field.name === metric.log?.field)?.type);
      expect(metric).toMatchObject({ frequency: 'year', minValue: null, maxValue: null });
    }
    expect(localized.flatMap((area) => area.metrics).filter((metric) => metric.type !== 'log').every((metric) => metric.log === null)).toBe(true);
  });

  it('plans the workout program’s lifting, cardio and days off on days of the week (slice 12)', () => {
    const workout = localizeLifeTemplates('en').areas.find((area) => area.key === 'workout')!;
    const planned = workout.metrics.filter((metric) => metric.plannedDays.length > 0).map((metric) => [metric.key, metric.plannedDays]);
    expect(planned).toEqual([['lifting-days', [1, 3, 5]], ['cardio-days', [2, 4]], ['days-off', [6, 7]]]);
    expect(localizeLifeTemplates('en').areas.flatMap((area) => area.metrics).filter((metric) => metric.plannedDays.length > 0)).toHaveLength(3);
  });

  it('chooses only areas and metrics of the catalogue in every template, with every formula input included explicitly', () => {
    for (const language of LIFE_TEMPLATE_LANGUAGES) {
      const localized = localizeLifeTemplates(language);
      expect(unique(localized.templates.map((template) => template.name))).toBe(true);
      for (const template of localized.templates) {
        expect(template.name.length).toBeGreaterThan(0);
        expect(template.description.length).toBeGreaterThan(0);
        const chosen = chooseLifeTemplateAreas(localized, template.areas);
        expect(template.areas.every((choice) => choice.metrics.length + (choice.logs ?? []).length > 0)).toBe(true);
        // Every formula input is already listed in the template so the setup preview counts match what is created
        for (const area of chosen) {
          const listed = new Set(template.areas.find((choice) => choice.key === area.key)?.metrics ?? []);
          for (const metric of area.metrics) {
            expect(metric.inputs.every((input) => listed.has(input))).toBe(true);
          }
        }
      }
    }
  });

  it('includes the starter templates for common life setups alongside the basics and full example', () => {
    const english = localizeLifeTemplates('en');
    const keys = english.templates.map((template) => template.key);
    for (const key of ['minimal', 'student', 'athlete', 'freelancer', 'parent', 'mental-health', 'personal-finance']) {
      expect(keys).toContain(key);
    }
    expect(lifeTemplateChoices(english, 'minimal')).toEqual([
      { key: 'life', metrics: ['happiness'], logs: [] },
      { key: 'health', metrics: ['overall'], logs: [] },
      { key: 'work', metrics: ['satisfaction'], logs: [] },
      { key: 'socials', metrics: ['friendships'], logs: [] },
    ]);
    const finance = lifeTemplateChoices(english, 'personal-finance');
    expect(finance.map((choice) => choice.key)).toEqual(['finances', 'assets', 'goods']);
    expect(finance.find((choice) => choice.key === 'assets')?.metrics).toContain('net-worth');
    expect(finance.find((choice) => choice.key === 'goods')?.logs).toEqual(['purchases']);
  });
});

describe('localizeLifeTemplates', () => {
  it('writes a rating’s scale as its range and labels, and a money unit in the language’s currency', () => {
    const french = localizeLifeTemplates('fr');
    const happiness = french.areas[0].metrics[0];
    expect(happiness).toMatchObject({ key: 'happiness', name: 'Bonheur', type: 'rating', minValue: 1, maxValue: 5, unit: null });
    expect(happiness.labels[4]).toEqual({ value: 5, label: 'Excellent' });
    expect(happiness.scale).toBe('Qualité');
    expect(french.areas.find((area) => area.key === 'finances')?.metrics[0]).toMatchObject({ name: 'Revenus', unit: '€', labels: [] });
    expect(localizeLifeTemplates('en').areas.find((area) => area.key === 'workout')?.metrics.find((metric) => metric.key === 'weight'))
      .toMatchObject({ unit: 'kg', minValue: 0, maxValue: 500, helpText: null, subArea: 'body' });
  });

  it('writes a log’s fields with a rating’s scale, a choice’s options and an amount in the language’s currency', () => {
    const trips = localizeLifeTemplates('es').areas.find((area) => area.key === 'travels')?.logs[0];
    expect(trips).toMatchObject({ key: 'trips', name: 'Escapadas', icon: '🧳' });
    const field = (key: string) => trips?.fields.find((item) => item.key === key);
    expect(field('expenses')).toEqual({ key: 'expenses', name: 'Gastos', type: 'money', minValue: 0, maxValue: null, unit: '€', labels: [] });
    expect(field('rating')).toMatchObject({ type: 'rating', minValue: 1, maxValue: 5, labels: expect.arrayContaining([{ value: 5, label: 'Excelente' }]) });
    expect(field('company')?.labels).toEqual([{ value: 1, label: 'Solo' }, { value: 2, label: 'En pareja' }, { value: 3, label: 'Con amigos' }, { value: 4, label: 'En familia' }]);
    expect(field('country')).toMatchObject({ type: 'text', unit: null, labels: [] });
  });

  it('gives a choice its options keyed from 1, the fixed scales their range, and keeps a duration’s unit of time as the API names it', () => {
    const spanish = localizeLifeTemplates('es');
    const metric = (area: string, key: string) => spanish.areas.find((item) => item.key === area)?.metrics.find((item) => item.key === key);
    expect(metric('workout', 'program')).toMatchObject({ type: 'choice', minValue: null, maxValue: null, labels: expect.arrayContaining([{ value: 5, label: 'Descanso' }]) });
    expect(metric('health', 'time-ill')).toMatchObject({ type: 'duration', unit: 'days', minValue: 0 });
    expect(metric('health', 'alcohol')).toMatchObject({ type: 'frequency', minValue: 0, maxValue: 4, labels: [] });
    expect(metric('health', 'skin')).toMatchObject({ type: 'trend', minValue: -2, maxValue: 2 });
    expect(metric('socials', 'in-relationship')).toMatchObject({ type: 'boolean', minValue: 0, maxValue: 1 });
    expect(metric('passions', 'typical-week')).toMatchObject({ type: 'text', minValue: null, maxValue: null, unit: null });
  });

  it('lists every metric of an area for a template that names none', () => {
    const english = localizeLifeTemplates('en');
    const example = lifeTemplateChoices(english, 'full-example');
    expect(example.map((choice) => choice.key)).toEqual(english.areas.map((area) => area.key));
    expect(example[0].metrics).toEqual(english.areas[0].metrics.map((metric) => metric.key));
    expect(example.find((choice) => choice.key === 'activities')?.logs).toEqual(['festivals', 'books']);
    expect(lifeTemplateChoices(english, 'life-basics')).toEqual([{ key: 'life', metrics: ['happiness', 'outlook-general'], logs: [] }]);
    expect(lifeTemplateChoices(english, 'socials-basics')[0].logs).toEqual([]);
  });

  it('reads an unknown unit key as the unit itself and an area without metrics in a template as none', () => {
    const tiny: LifeTemplateCatalog = {
      version: 1, scales: {}, units: {},
      areas: [{ key: 'a', icon: '🙂', color: '#000000', name: { en: 'A', fr: 'A', es: 'A' }, description: { en: '', fr: '', es: '' }, metrics: [
        { key: 'm', type: 'number', frequency: 'year', direction: 'neutral', unit: 'km', name: { en: 'M', fr: 'M', es: 'M' } },
      ] }],
      templates: [{ key: 't', icon: '🙂', name: { en: 'T', fr: 'T', es: 'T' }, description: { en: '', fr: '', es: '' }, areas: [{ area: 'missing' }] }],
    };
    const localized = localizeLifeTemplates('es', tiny);
    expect(localized.areas[0].metrics[0]).toMatchObject({ unit: 'km', minValue: null, maxValue: null });
    expect(localized.templates[0].areas).toEqual([{ key: 'missing', metrics: [], logs: [] }]);
    expect(localized.areas[0].logs).toEqual([]);
  });
});

describe('chooseLifeTemplateAreas', () => {
  const english = localizeLifeTemplates('en');

  it('keeps the catalogue’s order, each area and metric once, with only the metrics chosen', () => {
    const chosen = chooseLifeTemplateAreas(english, [
      { key: 'work', metrics: ['stress', 'productivity'] },
      { key: 'life', metrics: [] },
      { key: 'work', metrics: ['stress'] },
    ]);
    expect(chosen.map((area) => [area.key, area.metrics.map((metric) => metric.key)])).toEqual([['life', []], ['work', ['productivity', 'stress']]]);
  });

  it('chooses the metrics a chosen formula reads with it', () => {
    const [finances] = chooseLifeTemplateAreas(english, [{ key: 'finances', metrics: ['savings-rate'] }]);
    expect(finances.metrics.map((metric) => [metric.key, metric.formula])).toEqual([
      ['income', null], ['savings', null], ['savings-rate', 'ratio([Savings], [Income]) * 100'],
    ]);
  });

  it('refuses an area, a metric or a template the catalogue does not have', async () => {
    const attempt = (work: () => unknown) => new Promise((resolve, reject) => { try { resolve(work()); } catch (error) { reject(error); } });
    await expectApiError(attempt(() => chooseLifeTemplateAreas(english, [{ key: 'pets', metrics: [] }])), BadRequestException, 'LIFE_TEMPLATE_UNKNOWN');
    await expectApiError(attempt(() => chooseLifeTemplateAreas(english, [{ key: 'life', metrics: ['weight'] }])), BadRequestException, 'LIFE_TEMPLATE_UNKNOWN');
    await expectApiError(attempt(() => chooseLifeTemplateAreas(english, [{ key: 'life', metrics: [], logs: ['trips'] }])), BadRequestException, 'LIFE_TEMPLATE_UNKNOWN');
    await expectApiError(attempt(() => lifeTemplateChoices(english, 'nope')), BadRequestException, 'LIFE_TEMPLATE_UNKNOWN');
  });

  it('lists every ready-made log, the areas’ then those of none, in each language', () => {
    const english = localizeLifeTemplates('en');
    expect(english.readyLogs.map((log) => log.key)).toEqual([
      ...english.areas.flatMap((area) => area.logs.map((log) => log.key)),
      'films', 'workout-sessions', 'events', 'appointments', 'meals', 'lifts', 'symptoms', 'conditions', 'medications', 'gifts', 'clothes', 'vehicles', 'subscriptions',
    ]);
    expect(new Set(english.readyLogs.map((log) => log.key)).size).toBe(english.readyLogs.length);
    const sessions = localizeLifeTemplates('fr').readyLogs.find((log) => log.key === 'workout-sessions')!;
    expect(sessions).toMatchObject({ name: 'Séances de sport', icon: '🏋️' });
    expect(sessions.fields.map((field) => [field.name, field.type, field.unit])).toEqual([['Type', 'choice', null], ['Durée', 'number', 'min'], ['Effort', 'rating', null], ['Notes', 'text', null]]);
    expect(sessions.fields[0]!.labels.map((label) => label.label)).toEqual(['Musculation', 'Cardio', 'Mobilité', 'Sport']);
    expect(localizeLifeTemplates('es').readyLogs.find((log) => log.key === 'appointments')!.fields[2]).toMatchObject({ name: 'Coste', type: 'money', unit: '€', minValue: 0 });
  });
});
