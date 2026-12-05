import { describe, expect, it } from 'vitest';

import { templateCatalog } from './life.test-helpers';
import {
  addOwnMetric,
  applicationOf,
  chooseArea,
  chooseLog,
  chooseMetric,
  chosenAreas,
  countSelection,
  EMPTY_LIFE_SETUP,
  removeOwnMetric,
  selectionOfTemplate,
  type LifeSetupSelection,
} from './lifeSetupSelection';

const catalog = templateCatalog();
const [life, work] = catalog.areas as [typeof catalog.areas[0], typeof catalog.areas[0]];

describe('lifeSetupSelection', () => {
  it('starts from a template’s areas, metrics and logs', () => {
    const selection = selectionOfTemplate(catalog.templates[1]!);
    expect(selection.metrics).toEqual({ life: ['happiness', 'outlook-general'], work: ['stress', 'income'] });
    expect(selection.logs).toEqual({ life: [], work: ['projects'] });
    expect(countSelection(selection)).toEqual({ areas: 2, metrics: 4, logs: 1 });
    expect(chosenAreas(catalog, selection).map((area) => area.key)).toEqual(['life', 'work']);
  });

  it('chooses an area with every metric, and leaves it out with the metrics added to it', () => {
    let selection = chooseArea(EMPTY_LIFE_SETUP, work, true);
    selection = chooseArea(selection, life, true);
    expect(chosenAreas(catalog, selection).map((area) => area.key)).toEqual(['life', 'work']);
    selection = addOwnMetric(selection, life, { name: 'Gratitude', type: 'rating', frequency: 'month' }) as LifeSetupSelection;
    selection = chooseArea(selection, life, false);
    expect(selection).toEqual({ metrics: { work: ['stress', 'income'] }, logs: { work: ['projects'] }, added: {} });
  });

  it('ticks and unticks metrics, keeping the catalogue’s order', () => {
    let selection = chooseMetric({ metrics: { life: [] }, logs: {}, added: {} }, life, 'outlook-general', true);
    selection = chooseMetric(selection, life, 'happiness', true);
    expect(selection.metrics.life).toEqual(['happiness', 'outlook-general']);
    expect(chooseMetric(selection, life, 'happiness', false).metrics.life).toEqual(['outlook-general']);
  });

  it('ticks and unticks a log', () => {
    const selection = chooseLog({ metrics: { work: [] }, logs: {}, added: {} }, work, 'projects', true);
    expect(selection.logs.work).toEqual(['projects']);
    expect(chooseLog(selection, work, 'projects', false).logs.work).toEqual([]);
  });

  it('adds the writer’s own metric under a new name only, trimmed, and removes it', () => {
    const start: LifeSetupSelection = { metrics: { life: ['happiness'] }, logs: {}, added: {} };
    expect(addOwnMetric(start, life, { name: '  ', type: 'rating', frequency: 'month' })).toBe('lifeSetupOwnMetricRequired');
    expect(addOwnMetric(start, life, { name: 'HAPPINESS', type: 'number', frequency: 'year' })).toBe('lifeSetupOwnMetricTaken');
    const added = addOwnMetric(start, life, { name: ' Gratitude ', type: 'number', frequency: 'year' }) as LifeSetupSelection;
    expect(added.added.life).toEqual([{ name: 'Gratitude', type: 'number', frequency: 'year' }]);
    expect(addOwnMetric(added, life, { name: 'gratitude', type: 'rating', frequency: 'month' })).toBe('lifeSetupOwnMetricTaken');
    expect(countSelection(added)).toEqual({ areas: 1, metrics: 2, logs: 0 });
    expect(removeOwnMetric(added, 'life', 'Gratitude').added.life).toEqual([]);
  });

  it('sends the chosen areas in the catalogue’s order, with the writer’s own metrics where there are some', () => {
    let selection = chooseArea(EMPTY_LIFE_SETUP, work, true);
    selection = chooseArea(selection, life, true);
    selection = addOwnMetric(selection, work, { name: 'Commute', type: 'number', frequency: 'month' }) as LifeSetupSelection;
    expect(applicationOf(catalog, selection, 'fr')).toEqual({
      language: 'fr',
      areas: [
        { key: 'life', metrics: ['happiness', 'outlook-general'] },
        { key: 'work', metrics: ['stress', 'income'], logs: ['projects'], newMetrics: [{ name: 'Commute', type: 'number', frequency: 'month' }] },
      ],
    });
  });
});
