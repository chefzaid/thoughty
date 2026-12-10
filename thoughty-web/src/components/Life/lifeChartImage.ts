import { CARD_SCALE, CARD_THEMES, ellipsize, type CardThemeId } from '../ShareImageCard/shareCardLayout';
import type { LifeChartData } from './lifeCharts';

/**
 * A trend chart drawn as a picture to share (ADR 0029 › Scores and charts), like the entry's image card: its title, its
 * lines or bars on their levels, the periods under them, a legend and the Thoughty mark, on the card's colours. Drawn on
 * a canvas in the browser; nothing leaves the device until the writer downloads, copies or shares it.
 */

/** The picture's logical size; the PNG is drawn at `CARD_SCALE` times it (1600 × 900, a 16:9 picture). */
export const CHART_IMAGE_SIZE = { width: 800, height: 450 } as const;

const PADDING = 36;
const TITLE_SIZE = 26;
const LABEL_SIZE = 13;
const LEGEND_SIZE = 14;
const MARK_SIZE = 16;
const LOGO_SIZE = 22;
const SWATCH = 18;
const FONT_FAMILY = 'Inter, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

/** The charts' series colours (LifeScores.css), the light ones on the light card and the bright ones on the others. */
const SERIES_COLORS: Readonly<Record<'light' | 'other', readonly string[]>> = {
  light: ['#0072b2', '#b35900', '#a6266e', '#007a5a', '#6b5e00', '#c2410c', '#4338ca', '#4b5563'],
  other: ['#56b4e9', '#e69f00', '#f0a3d0', '#2fd4a3', '#f0e442', '#ff8a5c', '#a5b4fc', '#d1d5db'],
};
/** Each line's dashes besides its colour, as on the page, so lines stay apart without colour. */
const DASHES: readonly (readonly number[])[] = [[], [7, 4], [2, 4], [10, 4, 2, 4]];

export interface ChartImageContent {
  readonly data: LifeChartData;
  readonly kind: 'line' | 'bar';
  readonly theme: CardThemeId;
  readonly showMark: boolean;
  readonly markLabel: string;
}

const font = (weight: number, size: number) => `${weight} ${size}px ${FONT_FAMILY}`;
const colorOf = (theme: CardThemeId, index: number) => SERIES_COLORS[theme === 'light' ? 'light' : 'other'][index % 8]!;

/** The plot's box: right of the level labels, under the title, above the period labels and the legend. */
function plotBox(ctx: CanvasRenderingContext2D, content: ChartImageContent) {
  ctx.font = font(500, LABEL_SIZE);
  const labelWidth = Math.max(0, ...content.data.levels.map((level) => ctx.measureText(content.data.formatLevel(level)).width));
  const { width, height } = CHART_IMAGE_SIZE;
  return { left: PADDING + labelWidth + 10, right: width - PADDING, top: PADDING + TITLE_SIZE + 28, bottom: height - PADDING - LOGO_SIZE - LEGEND_SIZE - 44 };
}

/** The values of a line, joined where they follow each other; a period without one leaves a gap. */
function strokeRuns(ctx: CanvasRenderingContext2D, points: readonly ({ x: number; y: number } | null)[]) {
  let drawing = false;
  ctx.beginPath();
  for (const point of points) {
    if (!point) {
      drawing = false;
      continue;
    }
    if (drawing) ctx.lineTo(point.x, point.y);
    else ctx.moveTo(point.x, point.y);
    drawing = true;
  }
  ctx.stroke();
}

/** Each series' name beside its colour, along one row, the names shortened to share the width. */
function drawLegend(ctx: CanvasRenderingContext2D, content: ChartImageContent, y: number) {
  const { series } = content.data;
  const slot = (CHART_IMAGE_SIZE.width - 2 * PADDING) / Math.max(1, series.length);
  ctx.font = font(500, LEGEND_SIZE);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  series.forEach((line, index) => {
    const x = PADDING + index * slot;
    ctx.fillStyle = colorOf(content.theme, index);
    ctx.fillRect(x, y - 3, SWATCH, 6);
    ctx.fillStyle = CARD_THEMES[content.theme].text;
    ctx.fillText(ellipsize(line.name, slot - SWATCH - 14, (text) => ctx.measureText(text).width), x + SWATCH + 6, y);
  });
}

/**
 * Draws the chart on `canvas` at the picture's size; false when the browser gives no 2D context. The `logo` (the app's
 * mark) goes before the brand's name when the mark is shown.
 */
export function drawChartImage(canvas: HTMLCanvasElement, content: ChartImageContent, logo: CanvasImageSource | null): boolean {
  const { width, height } = CHART_IMAGE_SIZE;
  canvas.width = width * CARD_SCALE;
  canvas.height = height * CARD_SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const theme = CARD_THEMES[content.theme];
  const { data } = content;
  ctx.setTransform(CARD_SCALE, 0, 0, CARD_SCALE, 0, 0);

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  theme.background.forEach((stop, index) => gradient.addColorStop(index / Math.max(1, theme.background.length - 1), stop));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.text;
  ctx.font = font(700, TITLE_SIZE);
  ctx.fillText(ellipsize(data.title, width - 2 * PADDING, (text) => ctx.measureText(text).width), PADDING, PADDING);

  const box = plotBox(ctx, content);
  const step = (box.right - box.left) / Math.max(1, data.periods.length);
  const xOf = (index: number) => box.left + step * index + step / 2;
  const yOf = (value: number) => box.bottom - ((value - data.scale.low) / (data.scale.high - data.scale.low)) * (box.bottom - box.top);

  ctx.font = font(500, LABEL_SIZE);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.strokeStyle = theme.muted;
  ctx.lineWidth = 0.5;
  for (const level of data.levels) {
    const y = yOf(level);
    ctx.fillStyle = theme.muted;
    ctx.fillText(data.formatLevel(level), box.left - 10, y);
    ctx.beginPath();
    ctx.moveTo(box.left, y);
    ctx.lineTo(box.right, y);
    ctx.stroke();
  }

  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  const baseline = yOf(data.scale.low <= 0 && data.scale.high >= 0 ? 0 : data.scale.low);
  const barWidth = (step * 0.8) / Math.max(1, data.series.length);
  data.series.forEach((line, index) => {
    ctx.strokeStyle = colorOf(content.theme, index);
    ctx.fillStyle = colorOf(content.theme, index);
    if (content.kind === 'bar') {
      line.values.forEach((value, at) => {
        if (value === null) return;
        const top = Math.min(yOf(value), baseline);
        ctx.fillRect(xOf(at) - step * 0.4 + barWidth * index, top, barWidth, Math.max(1, Math.abs(yOf(value) - baseline)));
      });
      return;
    }
    ctx.setLineDash([...DASHES[index % DASHES.length]!]);
    strokeRuns(ctx, line.values.map((value, at) => (value === null ? null : { x: xOf(at), y: yOf(value) })));
    ctx.setLineDash([]);
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = theme.muted;
  ctx.font = font(500, LABEL_SIZE);
  const tickWidth = (box.right - box.left) / Math.max(1, data.ticks.length);
  for (const tick of data.ticks) {
    ctx.fillText(ellipsize(tick.label, tickWidth - 4, (text) => ctx.measureText(text).width), xOf(tick.index), box.bottom + 8);
  }

  drawLegend(ctx, content, box.bottom + LABEL_SIZE + 26);

  if (content.showMark) {
    const middle = height - PADDING - LOGO_SIZE / 2;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = font(700, MARK_SIZE);
    const right = width - PADDING;
    ctx.fillText(content.markLabel, right, middle);
    if (logo) ctx.drawImage(logo, right - ctx.measureText(content.markLabel).width - 8 - LOGO_SIZE, middle - LOGO_SIZE / 2, LOGO_SIZE, LOGO_SIZE);
  }
  return true;
}

/** The picture's file name: the chart's title in plain letters, after the app's name (`thoughty-happiness.png`). */
export function chartImageFilename(title: string): string {
  const slug = title.normalize('NFKD').replaceAll(/[̀-ͯ]/g, '').toLowerCase().replaceAll(/[^a-z0-9]+/g, ' ').trim().replaceAll(' ', '-').slice(0, 60);
  return `thoughty-${slug || 'chart'}.png`;
}
