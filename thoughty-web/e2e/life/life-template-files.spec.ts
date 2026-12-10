import { readFileSync } from 'node:fs';

import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect, test } from '../support/test';

/**
 * Life tracking slice 16: template files on /life/setup, an area saved as a file of its sub-areas, metrics and logs by
 * name without values, and a file added by name as a template is, then undone, with axe.
 */
const NOW = new Date('2026-12-10T10:00:00');
const at = '2026-12-01T09:00:00.000Z';

const life: MockLifeOptions = {
  areas: [
    { id: 1, name: 'Work', icon: '💼', color: '#2A9D8F', description: null, position: 0, archived: false, createdAt: at, updatedAt: at },
    { id: 2, name: 'Health', icon: '🏃', color: null, description: null, position: 1, archived: false, createdAt: at, updatedAt: at },
  ],
  subAreas: [{ id: 5, areaId: 1, name: 'Craft', position: 0 }],
  metrics: [{ id: 6, areaId: 1, subAreaId: 5, name: 'Focus', helpText: null, type: 'rating', frequency: 'month', direction: 'higher', minValue: 1, maxValue: 5, unit: null, labels: [], archived: false, position: 0 }],
  values: [{ metricId: 6, period: '2026-11', value: 4, text: null, notApplicable: false }],
  logs: [{ id: 4, areaId: 1, name: 'Books', icon: '📚', position: 0, archived: false }],
  logFields: [{ id: 31, logId: 4, name: 'Rating', type: 'rating', minValue: 1, maxValue: 5, unit: null, labels: [], position: 0 }],
};

const garden = {
  format: 'thoughty-life-template',
  version: 1,
  areas: [{ name: 'Garden', icon: '🌱', color: null, description: null, subAreas: [], metrics: [{ name: 'Harvest', type: 'number', frequency: 'month', unit: 'kg' }], logs: [] }],
};

test.describe('Life tracking template files', () => {
  test('saves an area as a template file without its values, and adds a file given, then undoes it', async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    await setupMockApp(page, { startAuthenticated: true, config: { language: 'en', theme: 'dark', lifeTracking: true }, life });
    await page.goto('/life/setup');
    const section = page.getByRole('region', { name: 'Template files' });
    await expect(section).toBeVisible();
    const results = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);

    await section.getByLabel('Save as a file').selectOption({ label: '💼 Work' });
    const [download] = await Promise.all([page.waitForEvent('download'), section.getByRole('button', { name: 'Download the template file' }).click()]);
    expect(download.suggestedFilename()).toBe('thoughty-template-work.json');
    const file = JSON.parse(readFileSync((await download.path())!, 'utf8')) as { areas: { name: string; subAreas: string[]; metrics: { subArea: string }[]; logs: { fields: { name: string }[] }[] }[] };
    expect(file.areas.map((area) => area.name)).toEqual(['Work']);
    expect(file.areas[0]!.metrics[0]!.subArea).toBe('Craft');
    expect(file.areas[0]!.logs[0]!.fields[0]!.name).toBe('Rating');
    expect(JSON.stringify(file)).not.toContain('2026-11');
    await expect(section.getByText('The template file is downloaded.')).toBeVisible();

    await section.getByLabel('Add from a template file').setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"notes": 1}') });
    await expect(section.getByRole('alert')).toHaveText('This is not a Thoughty template file.');

    await section.getByLabel('Add from a template file').setInputFiles({ name: 'garden.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(garden)) });
    await expect(page).toHaveURL(/\/life$/);
    await expect(page.getByRole('link', { name: 'Garden' })).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('link', { name: 'Garden' })).toHaveCount(0);
  });
});
