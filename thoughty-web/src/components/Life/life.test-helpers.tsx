import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';

import type { LifeArea, LifeAreaDetail, LifeMetric, LifeSubArea, LifeValue } from '../../services/api';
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
  maxValue: 5,
  unit: null,
  labels: [{ value: 5, label: 'Excellent' }],
  position: 0,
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
    setValue: vi.fn(),
    clearValue: vi.fn(),
  };
}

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
