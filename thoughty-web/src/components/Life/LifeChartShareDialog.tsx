import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useDialogFocus } from '../../hooks/useDialogFocus';
import type { TranslationFunction } from '../../types';
import { canCopyImage, canShareImages } from '../ShareImageCard/shareCardExport';
import { CARD_THEME_IDS, type CardThemeId } from '../ShareImageCard/shareCardLayout';
import { useCardLogo } from '../ShareImageCard/useCardLogo';
import { useShareCardExport } from '../ShareImageCard/useShareCardExport';
import { chartImageFilename, drawChartImage } from './lifeChartImage';
import type { LifeChartData } from './lifeCharts';

interface LifeChartShareDialogProps {
  readonly data: LifeChartData;
  readonly kind: 'line' | 'bar';
  /** The page's theme, which the dialog and the picture start from. */
  readonly isDark: boolean;
  readonly onClose: () => void;
  readonly t: TranslationFunction;
}

const BRAND = 'Thoughty';
const THEME_LABELS: Readonly<Record<CardThemeId, string>> = { light: 'shareImageThemeLight', dark: 'shareImageThemeDark', violet: 'shareImageThemeViolet' };

/**
 * Shares a trend chart as a picture (ADR 0029 › Scores and charts), as the entry's image card does: the chart drawn on
 * a canvas in the browser, previewed here on the card's colours, then downloaded, copied or handed to the device's share
 * sheet as a PNG. Nothing leaves the device until the writer chooses where it goes; the values on it are theirs to show.
 */
function LifeChartShareDialog({ data, kind, isDark, onClose, t }: LifeChartShareDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const titleId = useId();
  const themeId = useId();
  const [theme, setTheme] = useState<CardThemeId>(isDark ? 'dark' : 'light');
  const [showMark, setShowMark] = useState(true);
  const logo = useCardLogo();
  const exporter = useShareCardExport({ canvasRef, filename: chartImageFilename(data.title), shareTitle: data.title });
  const copySupported = useMemo(canCopyImage, []);
  const shareSupported = useMemo(canShareImages, []);

  useDialogFocus({ isOpen: true, dialogRef, initialFocusRef: closeRef, onClose });

  useEffect(() => {
    if (canvasRef.current) drawChartImage(canvasRef.current, { data, kind, theme, showMark, markLabel: BRAND }, logo);
  }, [data, kind, logo, showMark, theme]);

  const panelClass = isDark ? 'border-gray-700 bg-gray-800 text-gray-100' : 'border-gray-200 bg-white text-gray-900';
  const borderClass = isDark ? 'border-gray-700' : 'border-gray-200';
  const fieldClass = isDark ? 'border-gray-600 bg-gray-900 text-gray-100' : 'border-gray-300 bg-white text-gray-900';
  const secondaryButtonClass = `rounded border px-4 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
    isDark ? 'border-gray-600 text-gray-200 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-100'
  }`;
  let statusClass = isDark ? 'text-green-300' : 'text-green-700';
  if (exporter.status?.tone === 'error') statusClass = isDark ? 'text-red-300' : 'text-red-700';

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop: a pointer target only; keyboard users close with Escape or the Close button. */}
      <button type="button" className="absolute inset-0 cursor-default bg-black/60" onClick={onClose} aria-hidden="true" tabIndex={-1} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative z-10 m-0 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border p-0 shadow-2xl ${panelClass}`}
      >
        <header className={`flex items-center justify-between border-b px-5 py-4 ${borderClass}`}>
          <h3 id={titleId} className="text-lg font-semibold">{t('shareAsImage')}</h3>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded p-1 text-gray-500 transition-colors hover:bg-gray-500/10 hover:text-gray-300"
            title={t('close')}
            aria-label={t('close')}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <div className="grid gap-5 overflow-y-auto px-5 py-4">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={t('lifeChartImageAlt', { title: data.title })}
            className={`privacy-text h-auto w-full rounded-lg border shadow-lg ${borderClass}`}
          />
          <p role="note" className={`rounded border px-3 py-2 text-sm ${isDark ? 'border-amber-500/40 bg-amber-500/10 text-amber-200' : 'border-amber-300 bg-amber-50 text-amber-800'}`}>
            {t('lifeChartShareNote')}
          </p>
          <div className="flex flex-wrap items-end gap-5">
            <div>
              <label htmlFor={themeId} className="mb-1 block text-sm font-medium">{t('shareImageColors')}</label>
              <select id={themeId} value={theme} onChange={(event) => setTheme(event.target.value as CardThemeId)} className={`rounded border px-3 py-2 text-sm ${fieldClass}`}>
                {CARD_THEME_IDS.map((each) => <option key={each} value={each}>{t(THEME_LABELS[each])}</option>)}
              </select>
            </div>
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={showMark} onChange={(event) => setShowMark(event.target.checked)} />
              {t('lifeChartShowMark')}
            </label>
          </div>
          {!copySupported && !shareSupported && <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{t('shareImageUnsupported')}</p>}
          <output aria-live="polite" className={`block min-h-[1.25rem] text-sm ${statusClass}`}>
            {exporter.status ? t(exporter.status.message) : ''}
          </output>
        </div>
        <footer className={`flex flex-wrap justify-end gap-3 border-t px-5 py-4 ${borderClass}`}>
          <button type="button" onClick={onClose} className={secondaryButtonClass}>{t('close')}</button>
          {shareSupported && <button type="button" onClick={() => void exporter.share()} disabled={exporter.busy} className={secondaryButtonClass}>{t('shareImageShare')}</button>}
          {copySupported && <button type="button" onClick={() => void exporter.copy()} disabled={exporter.busy} className={secondaryButtonClass}>{t('shareImageCopy')}</button>}
          <button
            type="button"
            onClick={() => void exporter.download()}
            disabled={exporter.busy}
            className="rounded bg-sky-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {t('shareImageDownload')}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}

export default LifeChartShareDialog;
