import { describe, expect, it } from 'vitest';

import type { LifeLog, LifeLogItem, LifeValue } from '../../services/api';
import { nodeBlobClass } from '../../test/nodeBlob';
import { parseDelimited } from '../../utils/delimitedText';
import { readXlsx } from '../../utils/xlsxReader';
import { area, metric, t } from './life.test-helpers';
import { lifeWords } from './lifeCells';
import { lifeExportFilename, lifeExportJson, lifeExportXlsx, lifeItemsCsv, lifeValuesCsv, type LifeExportData } from './lifeExport';
import { lifeNumberFormat } from './lifeValues';

const value = (metricId: number, period: string, number: number | null, extra: Partial<LifeValue> = {}): LifeValue =>
  ({ metricId, period, value: number, text: null, notApplicable: false, counted: false, ...extra });
const health = area({ id: 1, name: 'Health' });
const travels = area({ id: 2, name: 'Été & voyages', position: 1 });
const happiness = metric({ id: 6, name: 'Happiness', position: 0 });
const sleep = metric({ id: 7, name: 'Sleep', type: 'duration', frequency: 'day', minValue: 0, maxValue: 24, unit: 'hours', position: 1 });
const trips: LifeLog = {
  id: 4, areaId: 2, name: 'Trips', icon: '🧳', position: 0, archived: false, itemCount: 2,
  fields: [{ id: 31, logId: 4, name: 'Country', type: 'text', minValue: null, maxValue: null, unit: null, labels: [], position: 0 }],
} as unknown as LifeLog;
const item = (id: number, title: string, fields: Partial<LifeLogItem> = {}) =>
  ({ id, logId: 4, title, status: 'done', occurredOn: '2025-05-10', endedOn: '2025-05-14', values: [], ...fields }) as LifeLogItem;
const data: LifeExportData = {
  areas: [health, travels],
  metrics: [sleep, happiness],
  values: [
    value(6, '2025-02', 3, { marker: 'flu' }),
    value(6, '2025-01', 4),
    value(6, '2025-03', null, { notApplicable: true }),
    value(6, '2025-04', 2, { counted: true }),
    value(7, '2025-01-05', 7.5),
  ],
  logs: [trips],
  items: new Map([[4, [item(120, 'Lisbon', { values: [{ fieldId: 31, value: null, text: 'Portugal', date: null }] }), item(121, 'Kyoto', { status: 'wishlist', occurredOn: null, endedOn: null })]]]),
};
const formatting = { words: lifeWords(t), format: lifeNumberFormat('en'), language: 'en', t };

describe('lifeExport', () => {
  it('writes the values a row each, as the grids write them, for the import to read back', () => {
    expect(parseDelimited(lifeValuesCsv(data, formatting), ',')).toEqual([
      ['Area', 'Metric', 'Period', 'Value'],
      ['Health', 'Happiness', '2025-01', '4'],
      ['Health', 'Happiness', '2025-02', '3 | flu'],
      ['Health', 'Happiness', '2025-03', 'n/a'],
      ['Health', 'Sleep', '2025-01-05', '7:30'],
    ]);
  });

  it('writes the log items with their status, days and fields', () => {
    expect(parseDelimited(lifeItemsCsv(data, formatting), ',')).toEqual([
      ['Area', 'Log', 'Title', 'Status', 'Date', 'Last day', 'Fields'],
      ['Été & voyages', 'Trips', 'Lisbon', 'Done', '2025-05-10', '2025-05-14', 'Country: Portugal'],
      ['Été & voyages', 'Trips', 'Kyoto', 'Wishlist', '', '', ''],
    ]);
  });

  it('writes everything as JSON, the definitions with their values and items, and names the files', () => {
    const json = JSON.parse(lifeExportJson(data, '2026-12-10T10:00:00.000Z')) as {
      format: string; version: number; exportedAt: string;
      areas: { name: string; metrics: { name: string; values: unknown[] }[]; logs: { name: string; fields: unknown[]; items: { title: string; values: unknown[] }[] }[] }[];
    };
    expect([json.format, json.version, json.exportedAt]).toEqual(['thoughty-life-tracking', 1, '2026-12-10T10:00:00.000Z']);
    expect(json.areas.map((each) => each.name)).toEqual(['Health', 'Été & voyages']);
    expect(json.areas[0]!.metrics.map((each) => [each.name, each.values.length])).toEqual([['Happiness', 3], ['Sleep', 1]]);
    expect(json.areas[0]!.metrics[0]!.values[1]).toEqual({ period: '2025-02', value: 3, text: null, notApplicable: false, marker: 'flu' });
    const partialJson = JSON.parse(lifeExportJson({ ...data, values: [value(6, '2025-01', 4, { coverage: 0.5 })] }, '2026-12-10T10:00:00.000Z')) as {
      areas: { metrics: { values: unknown[] }[] }[];
    };
    expect(partialJson.areas[0]!.metrics[0]!.values[0]).toEqual({ period: '2025-01', value: 4, text: null, notApplicable: false, marker: null, coverage: 0.5 });
    expect(parseDelimited(lifeValuesCsv({ ...data, values: [value(6, '2025-01', 4, { coverage: 0.5 })] }, formatting), ',')[1]).toEqual(['Health', 'Happiness', '2025-01', '4 @50%']);
    expect(json.areas[1]!.logs[0]!.items[0]).toEqual({
      title: 'Lisbon', status: 'done', occurredOn: '2025-05-10', endedOn: '2025-05-14', values: [{ field: 'Country', value: null, text: 'Portugal', date: null }],
    });
    expect(lifeExportFilename(travels, '2026-12-10', 'csv', 'items')).toBe('thoughty-ete-voyages-items-2026-12-10.csv');
    expect(lifeExportFilename(null, '2026-12-10', 'json', null)).toBe('thoughty-life-tracking-2026-12-10.json');
    expect(lifeExportFilename(null, '2026-12-10', 'xlsx', null)).toBe('thoughty-life-tracking-2026-12-10.xlsx');
    expect(lifeExportFilename(area({ name: '😊' }), '2026-12-10', 'csv', 'values')).toBe('thoughty-area-values-2026-12-10.csv');
  });

  it('writes an Excel workbook with Values and Log items sheets that readXlsx reads back cleanly', async () => {
    const NodeBlob = await nodeBlobClass();
    const workbook = lifeExportXlsx(data, formatting);
    const parsed = await readXlsx(new NodeBlob([workbook as BlobPart]));
    expect(parsed.sheets).toEqual([
      { name: 'Values', rows: parseDelimited(lifeValuesCsv(data, formatting), ',') },
      { name: 'Log items', rows: parseDelimited(lifeItemsCsv(data, formatting), ',') },
    ]);
  });
});
