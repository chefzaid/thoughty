import type { TranslationFunction } from '../../types';
import { heatClass } from './lifeHeat';
import type { LifeHeatData } from './lifeScoreCharts';
import { LifeScore, LifeTableScroll } from './LifeScoreTables';

interface LifeHeatTableProps {
  readonly data: LifeHeatData;
  /** The id of a heading outside that names it (a dashboard widget's): it then has no heading of its own. */
  readonly labelledBy?: string;
  readonly t: TranslationFunction;
}

/**
 * A heatmap drawn as a table (ADR 0029 › Area scores and dashboards): each cell holds its value in words and takes the
 * grids' colour for how good it is, with the bar under it as long as its level, so it reads without colour or sight.
 * Values and colours follow the privacy blur, as the grids' do.
 */
function LifeHeatTable({ data, labelledBy, t }: LifeHeatTableProps) {
  return (
    <div className="life-chart">
      {!labelledBy && <h3 className="life-group-title">{data.title}</h3>}
      <LifeTableScroll label={data.title}>
        <table className="life-grid life-scores-table life-heat-table" aria-labelledby={labelledBy}>
          {!labelledBy && <caption className="sr-only">{data.title}</caption>}
          <thead>
            <tr>
              <th scope="col">{data.rowHeader}</th>
              {data.columns.map((column) => (
                <th key={column.key} scope="col"><abbr title={column.full}>{column.label}</abbr></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row) => (
              <tr key={row.key}>
                <th scope="row">{row.name}</th>
                {row.cells.map((cell, index) => (
                  <td key={data.columns[index]!.key} className={cell.heat ? heatClass(cell.heat) : undefined}>
                    <LifeScore text={cell.text} t={t} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </LifeTableScroll>
    </div>
  );
}

export default LifeHeatTable;
