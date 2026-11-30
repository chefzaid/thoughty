import type { OpenRouterUsageDashboard } from "../../services/api";
import type { TranslationFunction } from "./types";

interface AiUsageByTaskProps {
  readonly rows: OpenRouterUsageDashboard["thoughty"]["byTask"];
  readonly formatNumber: (value: number) => string;
  readonly formatCost: (value: number) => string;
  readonly t: TranslationFunction;
}

/**
 * The writer's own-key usage per AI task over the dashboard's period: calls, tokens and cost. Calls recorded before
 * Thoughty recorded each call's task show as "Not recorded", with a line saying what that means.
 */
function AiUsageByTask({ rows, formatNumber, formatCost, t }: Readonly<AiUsageByTaskProps>) {
  if (rows.length === 0) return null;
  return (
    <div className="ai-usage-by-task">
      <table>
        <caption>{t("usageByTask")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("usageTask")}</th>
            <th scope="col">{t("requests")}</th>
            <th scope="col">{t("totalTokens")}</th>
            <th scope="col">{t("thoughtyCost")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.task ?? "not-recorded"}>
              <th scope="row">{row.task ? t(`aiTask_${row.task}`) : t("aiTaskNotRecorded")}</th>
              <td>{formatNumber(row.requests)}</td>
              <td>{formatNumber(row.totalTokens)}</td>
              <td>{formatCost(row.cost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.some((row) => row.task === null) && <p>{t("usageByTaskNotRecorded")}</p>}
    </div>
  );
}

export default AiUsageByTask;
