import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeContext } from '../ShareImageCard/shareCard.test-utils';
import type { LifeChartData } from './lifeCharts';
import LifeTrendChart from './LifeTrendChart';
import { t } from './life.test-helpers';

const downloadBlob = vi.hoisted(() => vi.fn());
vi.mock('../../utils/downloadFile', () => ({ downloadBlob }));

const PNG = new Blob(['png'], { type: 'image/png' });
const data: LifeChartData = {
  title: 'Happiness month by month',
  periodHeader: 'Month',
  periods: ['January 2026', 'February 2026'],
  ticks: [{ index: 0, label: 'Jan' }, { index: 1, label: 'Feb' }],
  series: [{ key: 'a', name: 'Happiness', values: [3, 4] }],
  scale: { low: 1, high: 5 },
  levels: [1, 3, 5],
  format: String,
  formatLevel: String,
};

describe('sharing a trend chart as an image', () => {
  beforeEach(() => {
    const { ctx } = createFakeContext();
    const lines = { beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), setLineDash: vi.fn() };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => Object.assign(ctx, lines) as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(PNG));
  });

  afterEach(() => vi.restoreAllMocks());

  it('opens a picture of the chart in the page’s colours, downloads it as a PNG, and gives focus back on closing', async () => {
    const user = userEvent.setup();
    render(<div className="life-page light"><LifeTrendChart data={data} t={t} /></div>);

    const share = screen.getByRole('button', { name: 'Share Happiness month by month as an image' });
    await user.click(share);
    const dialog = screen.getByRole('dialog', { name: 'Share as image' });
    expect(screen.getByRole('img', { name: 'Picture of the chart Happiness month by month' })).toHaveClass('privacy-text');
    expect(screen.getByLabelText('Colors')).toHaveValue('light');
    expect(screen.getByRole('note')).toHaveTextContent('The picture shows your values.');
    expect(screen.getByRole('checkbox', { name: 'Show the Thoughty mark' })).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Download PNG' }));
    expect(downloadBlob).toHaveBeenCalledWith(PNG, 'thoughty-happiness-month-by-month.png');
    expect(dialog).toHaveTextContent('Image downloaded.');

    await user.click(screen.getAllByRole('button', { name: 'Close' })[0]!);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(share).toHaveFocus();
  });

  it('starts dark outside a light page', async () => {
    const user = userEvent.setup();
    render(<div className="life-page"><LifeTrendChart data={data} kind="bar" t={t} /></div>);
    await user.click(screen.getByRole('button', { name: 'Share Happiness month by month as an image' }));
    expect(screen.getByLabelText('Colors')).toHaveValue('dark');
  });
});
