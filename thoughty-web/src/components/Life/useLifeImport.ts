import { useMemo, useState } from 'react';

import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { writersWeekStart } from '../../utils/writersCalendar';
import { lifeWords, parseLifeCell } from './lifeCells';
import { rangeOf } from './lifeDates';
import { LIFE_IMPORT_MAX_MB, readSpreadsheet, type Spreadsheet } from './lifeImportFile';
import { importPlan, type ImportRefusal, type ImportTarget } from './lifeImportPlan';
import { guessLayout, readSheet, type ImportColumns, type ImportLayout, type ImportSource } from './lifeImportRead';
import { lifePeriodText } from './lifeStatsFormat';
import { lifeNumberFormat } from './lifeValues';
import { useLifeAreas, useLifeInputs, useLifeValuesBatch, useLifeValuesOf, type LifeValueWrite } from './useLife';

/** A name as compared: in lower case, without accents, any separator between an area and a metric written alike. */
const nameKey = (text: string) => text.trim().toLowerCase().normalize('NFD').replaceAll(/\p{Diacritic}/gu, '').replaceAll(/\s*[›>:/-]\s*/g, '›').replaceAll(/\s+/g, ' ');

/** What the import did, said under it, with what the API refused and what taking it back sends. */
export interface ImportResult {
  readonly text: string;
  readonly refused: readonly ImportRefusal[];
  readonly undo: readonly LifeValueWrite[] | null;
}

/**
 * The spreadsheet import's state (ADR 0029 › Bringing history in): the file read in the browser, its sheet and layout,
 * each grid, column or name matched to one of the writer's metrics (by its name until the writer chooses), the plan
 * checked as the grid checks a value, and importing it in batches, with its undo.
 */
export function useLifeImport(language: Language, t: TranslationFunction) {
  const inputs = useLifeInputs();
  const areas = useLifeAreas();
  const save = useLifeValuesBatch();
  const [file, setFile] = useState<{ name: string; spreadsheet: Spreadsheet } | null>(null);
  const [problem, setProblem] = useState('');
  const [sheetIndex, setSheetIndex] = useState(0);
  const [shape, setShape] = useState<{ layout: ImportLayout; columns: ImportColumns }>({ layout: 'grid', columns: { date: 0, name: 1, value: 2 } });
  const [chosen, setChosen] = useState<ReadonlyMap<string, number | null>>(new Map());
  const [replace, setReplace] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const sheet = file?.spreadsheet.sheets[sheetIndex] ?? null;
  const metrics = useMemo(() => (inputs.data?.metrics ?? []).filter((metric) => !metric.archived && metric.type !== 'formula'), [inputs.data]);
  const areaOf = useMemo(() => new Map((areas.data?.areas ?? []).map((area) => [area.id, area])), [areas.data]);
  const reading = useMemo(
    () => (sheet ? readSheet(sheet.rows, shape.layout, shape.columns, language, file?.spreadsheet.date1904) : { sources: [], cells: [] }),
    [file, sheet, shape, language],
  );

  /** The metrics a source can go into: any tracked by hand, a grid only a monthly one. */
  const candidates = (source: ImportSource): LifeMetric[] => metrics.filter((metric) => !source.key.startsWith('grid:') || metric.frequency === 'month');
  /** The one metric named as the source is, alone or after its area's name (`Health › Mood`, `Health: Mood`). */
  const matched = (source: ImportSource): number | null => {
    const label = nameKey(source.label);
    const named = candidates(source).filter((metric) =>
      label === nameKey(metric.name) || label === nameKey(`${areaOf.get(metric.areaId)?.name ?? ''} › ${metric.name}`));
    return named.length === 1 ? named[0]?.id ?? null : null;
  };
  const targetId = (source: ImportSource) => (chosen.has(source.key) ? chosen.get(source.key) ?? null : matched(source));

  const targets = new Map<string, ImportTarget>();
  for (const source of reading.sources) {
    const metric = metrics.find((each) => each.id === targetId(source));
    if (metric) targets.set(source.key, { metric, range: rangeOf(areaOf.get(metric.areaId) ?? null, metric) });
  }
  const areaIds = [...new Set([...targets.values()].map((target) => target.metric.areaId))].sort((a, b) => a - b);
  const existing = useLifeValuesOf(areaIds);
  const words = lifeWords(t);
  const format = lifeNumberFormat(language);
  const plan = importPlan({
    reading, targets, existing, replace, language, t, weekStart: writersWeekStart(),
    read: (metric, text) => parseLifeCell(metric, text, words, format),
  });

  const chooseFile = async (picked: File | undefined) => {
    setResult(null);
    if (!picked) return;
    const read = await readSpreadsheet(picked);
    if ('problem' in read) {
      setFile(null);
      setProblem(t(`lifeImportFile_${read.problem}`, { mb: LIFE_IMPORT_MAX_MB }));
      return;
    }
    setProblem('');
    setFile({ name: picked.name, spreadsheet: read });
    setSheetIndex(0);
    setChosen(new Map());
    setShape(guessLayout(read.sheets[0]?.rows ?? [], language));
  };

  const chooseSheet = (index: number) => {
    setSheetIndex(index);
    setChosen(new Map());
    setShape(guessLayout(file?.spreadsheet.sheets[index]?.rows ?? [], language));
  };

  const run = async (writes: readonly LifeValueWrite[], undoing: boolean) => {
    setBusy(true);
    const outcome = await save(writes);
    setBusy(false);
    const refused = outcome.refused.map((refusal) => {
      const metric = metrics.find((each) => each.id === refusal.metricId);
      const what = metric ? `${metric.name}, ${lifePeriodText(metric.frequency, refusal.period, language, t)}` : refusal.period;
      return { ref: `${refusal.metricId}:${refusal.period}`, text: t('lifeGridRefusal', { cell: what, problem: t(`apiError_${refusal.code}`) }) };
    });
    const done = pluralPhrase(t, undoing ? 'lifeGridUndone' : 'lifeImportDone', outcome.saved.length, language);
    const refusedText = refused.length > 0 ? pluralPhrase(t, 'lifeImportRefusedCount', refused.length, language) : null;
    const back = outcome.saved.map((change) => ({ metricId: change.metricId, period: change.period, value: change.before }));
    setResult({
      text: [done, refusedText, outcome.error && t(outcome.error)].filter(Boolean).join(' '),
      refused,
      undo: !undoing && back.length > 0 ? back : null,
    });
  };

  return {
    loading: inputs.isPending || areas.isPending,
    failed: inputs.isError || areas.isError,
    retry: () => {
      void inputs.refetch();
      void areas.refetch();
    },
    file,
    problem,
    sheet,
    sheetIndex,
    shape,
    reading,
    plan,
    replace,
    busy,
    result,
    areaName: (metric: LifeMetric) => areaOf.get(metric.areaId)?.name ?? '',
    candidates,
    targetId,
    chooseFile,
    chooseSheet,
    setShape: (next: { layout: ImportLayout; columns: ImportColumns }) => {
      setShape(next);
      setChosen(new Map());
    },
    choose: (source: string, metricId: number | null) => setChosen((current) => new Map(current).set(source, metricId)),
    setReplace,
    apply: () => run(plan.writes, false),
    undo: () => (result?.undo ? run(result.undo, true) : Promise.resolve()),
  };
}

export type LifeImportState = ReturnType<typeof useLifeImport>;
