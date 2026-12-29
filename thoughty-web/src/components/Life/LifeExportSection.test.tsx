import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeArea } from '../../services/api';
import { XLSX_MIME_TYPE } from '../../utils/xlsxWriter';
import { area, metric, t } from './life.test-helpers';
import LifeExportSection from './LifeExportSection';
import type { LifeExportData } from './lifeExport';

const downloadBlob = vi.hoisted(() => vi.fn());
const exported = vi.hoisted(() => ({ requested: [] as { areas: number[]; enabled: boolean }[], failed: false }));
vi.mock('../../utils/downloadFile', () => ({ downloadBlob }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));
vi.mock('./useLifeExport', () => ({
  useLifeExport: (areas: readonly LifeArea[], enabled: boolean) => {
    exported.requested.push({ areas: areas.map((each) => each.id), enabled });
    const data: LifeExportData = { areas, metrics: [metric()], values: [{ metricId: 6, period: '2025-01', value: 4, text: null, notApplicable: false, counted: false }], logs: [], items: new Map() };
    return { data: enabled && !exported.failed ? data : null, failed: enabled && exported.failed };
  },
}));

/** A downloaded file's text, read as the browser reads it (its byte order mark taken off). */
const readBlob = (blob: Blob) => new Promise<string>((resolve) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as string);
  reader.readAsText(blob);
});

describe('LifeExportSection', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T10:00:00'));
    exported.requested = [];
    exported.failed = false;
    downloadBlob.mockReset();
  });

  afterEach(() => vi.useRealTimers());

  it('reads nothing until a file is asked for, then downloads everything’s or one area’s values, items or JSON', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<LifeExportSection areas={[area({ id: 1, name: 'Health' }), area({ id: 2, name: 'Work', icon: '💼' })]} language="en" t={t} />);

    expect(exported.requested.every((each) => !each.enabled)).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Values (CSV)' }));
    expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'thoughty-life-tracking-values-2026-12-10.csv');
    const csv = downloadBlob.mock.calls[0]![0] as Blob;
    expect(csv.type).toBe('text/csv;charset=utf-8');
    expect(await readBlob(csv)).toBe('Area,Metric,Period,Value\r\nHealth,Happiness,2025-01,4');
    expect(screen.getByRole('status')).toHaveTextContent('The file is downloaded.');

    await user.selectOptions(screen.getByLabelText('What to export'), '💼 Work');
    await user.click(screen.getByRole('button', { name: 'Everything (JSON)' }));
    expect(downloadBlob).toHaveBeenLastCalledWith(expect.any(Blob), 'thoughty-work-2026-12-10.json');
    expect(exported.requested.at(-1)?.areas).toEqual([2]);
    await user.click(screen.getByRole('button', { name: 'Log items (CSV)' }));
    expect(downloadBlob).toHaveBeenLastCalledWith(expect.any(Blob), 'thoughty-work-items-2026-12-10.csv');
    await user.click(screen.getByRole('button', { name: 'Spreadsheet (Excel)' }));
    expect(downloadBlob).toHaveBeenLastCalledWith(expect.any(Blob), 'thoughty-work-2026-12-10.xlsx');
    const xlsx = downloadBlob.mock.calls.at(-1)?.[0] as Blob;
    expect(xlsx.type).toBe(XLSX_MIME_TYPE);
  });

  it('says when the file cannot be made', async () => {
    exported.failed = true;
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<LifeExportSection areas={[area()]} language="en" t={t} />);
    await user.click(screen.getByRole('button', { name: 'Values (CSV)' }));
    expect(screen.getByRole('status')).toHaveTextContent('The file could not be made');
    expect(downloadBlob).not.toHaveBeenCalled();
  });
});
