import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';

import type { LifeArea, LifeAreaDetail, LifeMetric, LifeSubArea, LifeTemplateCatalog, LifeTemplateMetric, LifeValue } from '../../services/api';
import { createTestQueryClient } from '../../test/queryClient';
import { getTranslation } from '../../utils/translations';

export const t = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);

export const area = (overrides: Partial<LifeArea> = {}): LifeArea => ({
  id: 1,
  name: 'Health',
  icon: '🏃',
  color: '#2A9D8F',
  description: 'Body and mind',
  position: 0,
  startsOn: null,
  endsOn: null,
  eraId: null,
  diaryId: null,
  tags: [],
  scoreWeight: 1,
  sensitive: false,
  archived: false,
  metricCount: 2,
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-01T09:00:00.000Z',
  ...overrides,
});

export const metric = (overrides: Partial<LifeMetric> = {}): LifeMetric => ({
  id: 6,
  areaId: 1,
  subAreaId: null,
  name: 'Happiness',
  helpText: null,
  type: 'rating',
  frequency: 'month',
  direction: 'higher',
  minValue: 1,
  step: null,
  maxValue: 5,
  unit: null,
  labels: [{ value: 5, label: 'Excellent' }],
  scaleId: null,
  startsOn: null,
  endsOn: null,
  eraId: null,
  replacesMetricId: null,
  replacedByMetricId: null,
  position: 0,
  checkIn: true,
  counterTags: [],
  counterPersonIds: [],
  counterGroups: [],
  formula: null,
  rollup: null,
  logId: null,
  logFieldId: null,
  logFilterFieldId: null,
  logFilterValue: null,
  target: null,
  habit: false,
  plannedDays: [],
  scoreWeight: 1,
  archived: false,
  valueCount: 0,
  ...overrides,
});

export const subArea = (overrides: Partial<LifeSubArea> = {}): LifeSubArea => ({ id: 3, areaId: 1, name: 'Sleep', position: 0, ...overrides });

export const detailOf = (metrics: LifeMetric[], subAreas: LifeSubArea[] = [], overrides: Partial<LifeArea> = {}): LifeAreaDetail => ({
  area: area(overrides),
  subAreas,
  metrics,
  limits: { subAreas: 20, metrics: 100 },
});

export const ok = <T,>(data: T) => ({ data, error: null });
export const refused = (error: string) => ({ data: null, error });

/** The Life service the hooks reach, each call a mock. */
export function lifeServiceMock() {
  return {
    // The writer's tags a log item's picker suggests (the entries service's tag usage)
    fetchTagUsage: vi.fn().mockResolvedValue([]),
    // AI tag suggestions on log items and AI onboarding setup suggestions (createAiService)
    suggestTags: vi.fn().mockResolvedValue({ data: [], refusal: null }),
    suggestLifeSetup: vi.fn().mockResolvedValue({ data: [], refusal: null }),
    areas: vi.fn(),
    createArea: vi.fn(),
    reorderAreas: vi.fn(),
    area: vi.fn(),
    updateArea: vi.fn(),
    deleteArea: vi.fn(),
    createSubArea: vi.fn(),
    updateSubArea: vi.fn(),
    deleteSubArea: vi.fn(),
    createMetric: vi.fn(),
    reorderMetrics: vi.fn(),
    updateMetric: vi.fn(),
    deleteMetric: vi.fn(),
    values: vi.fn(),
    /** Every metric and log of every area (slice 10): none unless a test says otherwise. */
    inputs: vi.fn().mockResolvedValue(ok({ metrics: [], logs: [] })),
    setValue: vi.fn(),
    /** Several periods at once (slice 11): each recorded as sent unless a test says otherwise. */
    setValues: vi.fn(),
    clearValue: vi.fn(),
    templates: vi.fn(),
    applyTemplate: vi.fn(),
    undoTemplate: vi.fn(),
    succeedMetric: vi.fn(),
    scales: vi.fn().mockResolvedValue(ok({ scales: [], limit: 50 })),
    createScale: vi.fn(),
    updateScale: vi.fn(),
    deleteScale: vi.fn(),
    /** The life eras' list, which the same mocked service answers for the dates fields. */
    list: vi.fn().mockResolvedValue(ok({ lifeEras: [], limit: 100 })),
    /** The area's logs (slice 6): none unless a test says otherwise. */
    logs: vi.fn().mockResolvedValue(ok({ logs: [], limits: { logs: 20, fields: 30, items: 5000 } })),
    createLog: vi.fn(),
    updateLog: vi.fn(),
    deleteLog: vi.fn(),
    createField: vi.fn(),
    updateField: vi.fn(),
    deleteField: vi.fn(),
    items: vi.fn().mockResolvedValue(ok({ items: [] })),
    /** The writer's goals (slice 12): none unless a test says otherwise. */
    goals: vi.fn().mockResolvedValue(ok({ goals: [], limit: 50 })),
    createGoal: vi.fn(),
    updateGoal: vi.fn(),
    deleteGoal: vi.fn(),
    /** The dashboards and their widgets (slice 13): none unless a test says otherwise. */
    dashboards: vi.fn().mockResolvedValue(ok({ dashboards: [], limit: 10, widgetLimit: 20 })),
    createDashboard: vi.fn(),
    renameDashboard: vi.fn(),
    deleteDashboard: vi.fn(),
    reorderDashboards: vi.fn(),
    addWidget: vi.fn(),
    updateWidget: vi.fn(),
    deleteWidget: vi.fn(),
    reorderWidgets: vi.fn(),
    /** The life events (slice 14): none unless a test says otherwise. */
    events: vi.fn().mockResolvedValue(ok({ events: [], limit: 2000 })),
    mark: vi.fn(),
    unmark: vi.fn(),
    /** The year outlooks (slice 14b): none unless a test says otherwise. */
    outlooks: vi.fn().mockResolvedValue(ok({ outlooks: [], limit: 2000 })),
    set: vi.fn(),
    createItem: vi.fn(),
    updateItem: vi.fn(),
    deleteItem: vi.fn(),
    /** Notes on values, an area's entries, the check-in and its reminder (slice 7). */
    entryLinks: vi.fn().mockResolvedValue(ok({ links: [] })),
    linkEntry: vi.fn(),
    linkAreaEntry: vi.fn(),
    linkItemEntry: vi.fn(),
    unlinkEntry: vi.fn(),
    itemEntries: vi.fn().mockResolvedValue(ok({ entries: [], hasMore: false })),
    /** The check-in's reflections (slice 8). */
    keepReflection: vi.fn(),
    dropReflection: vi.fn(),
    areaEntries: vi.fn().mockResolvedValue(ok({ entries: [], hasMore: false })),
    checkIn: vi.fn(),
    reminder: vi.fn().mockResolvedValue(ok({ enabled: false, push: false, deliveryHour: 19, timeZone: 'Europe/Paris', nextSendAt: null, emailAvailable: true, pushAvailable: false })),
    saveReminder: vi.fn(),
    /** The writer's diaries and a new entry, which the same mocked service answers for notes and an area's entries. */
    fetchDiaries: vi.fn().mockResolvedValue([]),
    createEntry: vi.fn(),
  };
}

const templateMetric = (overrides: Partial<LifeTemplateMetric> & Pick<LifeTemplateMetric, 'key' | 'name'>): LifeTemplateMetric => ({
  helpText: null, subArea: null, type: 'rating', frequency: 'month', direction: 'higher', minValue: 1, maxValue: 5, unit: null, labels: [], scale: null, formula: null, inputs: [], log: null, plannedDays: [], ...overrides,
});

/** A small catalogue of templates: Life (Happiness, and Outlook's General) and Work (Stress, Pay, and a Projects log), with two templates and a ready-made Films log. */
export const templateCatalog = (): LifeTemplateCatalog => ({
  version: 1,
  areas: [
    {
      key: 'life', name: 'Life', icon: '🌱', color: '#2A9D8F', description: 'How life feels', subAreas: [{ key: 'outlook', name: 'Outlook' }],
      metrics: [
        templateMetric({ key: 'happiness', name: 'Happiness' }),
        templateMetric({ key: 'outlook-general', name: 'General', subArea: 'outlook', frequency: 'year' }),
      ],
      logs: [],
    },
    {
      key: 'work', name: 'Work', icon: '💼', color: '#264653', description: 'Jobs and projects', subAreas: [],
      metrics: [templateMetric({ key: 'stress', name: 'Stress', direction: 'lower' }), templateMetric({ key: 'income', name: 'Pay', type: 'number', minValue: 0, maxValue: null, unit: '€' })],
      logs: [{
        key: 'projects', name: 'Projects', icon: '🗂️',
        fields: [{ key: 'client', name: 'Client', type: 'text', minValue: null, maxValue: null, unit: null, labels: [] }],
      }],
    },
  ],
  readyLogs: [
    { key: 'projects', name: 'Projects', icon: '🗂️', fields: [{ key: 'client', name: 'Client', type: 'text', minValue: null, maxValue: null, unit: null, labels: [] }] },
    {
      key: 'films', name: 'Films', icon: '🎬',
      fields: [{ key: 'director', name: 'Director', type: 'text', minValue: null, maxValue: null, unit: null, labels: [] }, { key: 'rating', name: 'Rating', type: 'rating', minValue: 1, maxValue: 5, unit: null, labels: [] }],
    },
  ],
  templates: [
    { key: 'life-basics', name: 'Life basics', icon: '🌱', description: 'Happiness each month.', areas: [{ key: 'life', metrics: ['happiness'] }] },
    { key: 'full-example', name: 'The full example', icon: '🧭', description: 'Everything.', areas: [{ key: 'life', metrics: ['happiness', 'outlook-general'] }, { key: 'work', metrics: ['stress', 'income'], logs: ['projects'] }] },
  ],
});

export const valuesOf = (values: LifeValue[]) => ok({ values });

/** Renders a Life page inside the app's router and queries. */
export function renderLife(element: ReactElement, path = '/life') {
  const client = createTestQueryClient();
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>{element}</MemoryRouter>
    </QueryClientProvider>,
  );
}
