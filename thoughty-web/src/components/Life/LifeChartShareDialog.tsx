import { useEffect, useId, useMemo, useRef, useState } from 'react';

import type { TranslationFunction } from '../../types';
import ModalDialog from '../ModalDialog/ModalDialog';
import { modalDividerClass, modalSecondaryButtonClass } from '../ModalDialog/modalClasses';
import { canCopyImage, canShareImages } from '../ShareImageCard/shareCardExport';
import { CARD_THEME_IDS, type CardThemeId } from '../ShareImageCard/shareCardLayout';
import { useCardLogo } from '../ShareImageCard/useCardLogo';
import { useShareCardExport } from '../ShareImageCard/useShareCardExport';
import { chartImageFilename, drawChartImage } from './lifeChartImage';
import type { LifeChartData } from './lifeCharts';

interface LifeChartShareDialogProps {
  readonly data: LifeChartData;
  readonly kind: 'line' | 'bar' | 'stacked';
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

  useEffect(() => {
    if (canvasRef.current) drawChartImage(canvasRef.current, { data, kind, theme, showMark, markLabel: BRAND }, logo);
  }, [data, kind, logo, showMark, theme]);

  const borderClass = modalDividerClass(isDark);
  const fieldClass = isDark ? 'border-gray-600 bg-gray-900 text-gray-100' : 'border-gray-300 bg-white text-gray-900';
  const secondaryButtonClass = `rounded border px-4 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${modalSecondaryButtonClass(isDark)}`;
  let statusClass = isDark ? 'text-green-300' : 'text-green-700';
  if (exporter.status?.tone === 'error') statusClass = isDark ? 'text-red-300' : 'text-red-700';

  return (
    <ModalDialog
      isDark={isDark}
      onClose={onClose}
      initialFocusRef={closeRef}
      labelledBy={titleId}
      maxWidthClass="max-w-4xl"
      panelClassName="max-h-[92vh]"
      portal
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
    </ModalDialog>
  );
}

export default LifeChartShareDialog;
