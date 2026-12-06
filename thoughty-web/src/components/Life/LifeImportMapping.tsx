import { useId } from 'react';

import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import type { ImportSource } from './lifeImportRead';
import type { LifeImportState } from './useLifeImport';

interface LifeImportMappingProps {
  readonly state: LifeImportState;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/** The metrics a source can go into, under their areas, in the writer's order. */
function byArea(metrics: readonly LifeMetric[], areaName: (metric: LifeMetric) => string): [string, LifeMetric[]][] {
  const groups = new Map<number, [string, LifeMetric[]]>();
  for (const metric of metrics) {
    const group = groups.get(metric.areaId) ?? [areaName(metric), []];
    group[1].push(metric);
    groups.set(metric.areaId, group);
  }
  return [...groups.values()];
}

/**
 * Each grid, column or name the sheet holds, with the metric it goes into: matched by name until the writer chooses,
 * or left out. A grid goes only into a monthly metric. The values each holds are counted, to see what was read.
 */
function LifeImportMapping({ state, language, t }: LifeImportMappingProps) {
  const id = useId();
  const { reading } = state;
  const counts = new Map<string, number>();
  for (const cell of reading.cells) counts.set(cell.source, (counts.get(cell.source) ?? 0) + 1);
  const named = (source: ImportSource) => {
    if (source.label) return t('lifeImportSourceLabel', { label: source.label, where: source.where });
    return t(source.key.startsWith('grid:') ? 'lifeImportSourceGrid' : 'lifeImportSourceColumn', { where: source.where });
  };

  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="life-section-title">{t('lifeImportMatchTitle')}</h2>
      <p className="life-muted">{t('lifeImportMatchHelp')}</p>
      {reading.sources.length === 0 ? (
        <p className="life-empty">{t(state.shape.layout === 'grid' ? 'lifeImportNoGrids' : 'lifeImportNoSources')}</p>
      ) : (
        <div className="life-grid-scroll">
        <table className="life-import-mapping">
          <thead>
            <tr>
              <th scope="col">{t('lifeImportSource')}</th>
              <th scope="col">{t('lifeImportMetric')}</th>
              <th scope="col">{t('lifeImportValues')}</th>
            </tr>
          </thead>
          <tbody>
            {reading.sources.map((source) => (
              <tr key={source.key}>
                <th scope="row" id={`${id}-${source.key}`}>{named(source)}</th>
                <td>
                  <select
                    className="life-input"
                    aria-labelledby={`${id}-${source.key}`}
                    value={state.targetId(source) ?? ''}
                    onChange={(event) => state.choose(source.key, event.target.value === '' ? null : Number(event.target.value))}
                  >
                    <option value="">{t('lifeImportLeaveOut')}</option>
                    {byArea(state.candidates(source), state.areaName).map(([area, metrics]) => (
                      <optgroup key={area} label={area}>
                        {metrics.map((metric) => <option key={metric.id} value={metric.id}>{metric.name}</option>)}
                      </optgroup>
                    ))}
                  </select>
                </td>
                <td>{(counts.get(source.key) ?? 0).toLocaleString(language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </section>
  );
}

export default LifeImportMapping;
