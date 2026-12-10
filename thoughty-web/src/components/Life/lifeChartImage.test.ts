import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeContext, drawnText } from '../ShareImageCard/shareCard.test-utils';
import { chartImageFilename, drawChartImage, type ChartImageContent } from './lifeChartImage';
import type { LifeChartData } from './lifeCharts';

/** The card's fake context, with the strokes a chart draws its lines and levels with. */
function chartContext() {
  const { ctx, gradient } = createFakeContext();
  const lines = { strokeStyle: '', lineWidth: 1, lineJoin: 'miter', beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), setLineDash: vi.fn() };
  return { ctx: Object.assign(ctx, lines), gradient };
}

const chartData = (overrides: Partial<LifeChartData> = {}): LifeChartData => ({
  title: 'Happiness month by month',
  periodHeader: 'Month',
  periods: ['January 2026', 'February 2026', 'March 2026'],
  ticks: [{ index: 0, label: 'Jan' }, { index: 1, label: 'Feb' }, { index: 2, label: 'Mar' }],
  series: [{ key: 'a', name: 'Happiness', values: [3, null, 4] }, { key: 'b', name: 'Stress', values: [2, 3, 4] }],
  scale: { low: 1, high: 5 },
  levels: [1, 3, 5],
  format: String,
  formatLevel: String,
  ...overrides,
});

let fake: ReturnType<typeof chartContext>;
let canvas: HTMLCanvasElement;
const content = (overrides: Partial<ChartImageContent> = {}): ChartImageContent => ({ data: chartData(), kind: 'line', theme: 'dark', showMark: true, markLabel: 'Thoughty', ...overrides });

describe('drawChartImage', () => {
  beforeEach(() => {
    fake = chartContext();
    canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'getContext').mockImplementation(() => fake.ctx as unknown as CanvasRenderingContext2D);
  });

  it('draws the title, the levels, the periods, a legend and the mark on a 1600 × 900 picture', () => {
    expect(drawChartImage(canvas, content(), null)).toBe(true);
    expect([canvas.width, canvas.height]).toEqual([1600, 900]);
    expect(drawnText(fake.ctx)).toEqual(['Happiness month by month', '1', '3', '5', 'Jan', 'Feb', 'Mar', 'Happiness', 'Stress', 'Thoughty']);
    expect(fake.gradient.addColorStop).toHaveBeenCalledWith(0, '#1F2937');
    expect(fake.ctx.drawImage).not.toHaveBeenCalled();
  });

  it('breaks a line where a period has no value, dashes the second line, and draws bars instead when asked', () => {
    drawChartImage(canvas, content(), null);
    // Happiness: a point, a gap, a point; Stress: three joined points
    const happiness = fake.ctx.moveTo.mock.calls.length - 3 - 1;
    expect(happiness).toBe(2);
    expect(fake.ctx.lineTo).toHaveBeenCalledTimes(3 + 2);
    expect(fake.ctx.setLineDash).toHaveBeenCalledWith([7, 4]);

    fake = chartContext();
    drawChartImage(canvas, content({ kind: 'bar', theme: 'light' }), null);
    // The background, then five bars (a period without a value has none)
    expect(fake.ctx.fillRect).toHaveBeenCalledTimes(1 + 5 + 2);
    expect(fake.gradient.addColorStop).toHaveBeenCalledWith(0, '#FFFFFF');
  });

  it('puts the logo before the mark, leaves the mark out when asked, and draws nothing without a context', () => {
    const logo = document.createElement('img');
    drawChartImage(canvas, content(), logo);
    expect(fake.ctx.drawImage).toHaveBeenCalledTimes(1);
    fake = chartContext();
    drawChartImage(canvas, content({ showMark: false }), logo);
    expect(drawnText(fake.ctx)).not.toContain('Thoughty');
    expect(fake.ctx.drawImage).not.toHaveBeenCalled();
    vi.spyOn(canvas, 'getContext').mockReturnValue(null);
    expect(drawChartImage(canvas, content(), null)).toBe(false);
  });

  it('names the file after the chart in plain letters', () => {
    expect(chartImageFilename('Bonheur, mois par mois')).toBe('thoughty-bonheur-mois-par-mois.png');
    expect(chartImageFilename('Été — Ñandú')).toBe('thoughty-ete-nandu.png');
    expect(chartImageFilename('😊')).toBe('thoughty-chart.png');
  });
});
