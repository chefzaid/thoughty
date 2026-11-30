import type { OpenRouterUsageDashboard } from "../../services/api";
import { formatNumber, formatUsd } from "../../utils/numberFormat";
import type { Language } from "../../utils/translations";
import type { TranslationFunction } from "./types";

interface AiUsageByTaskProps {
  readonly rows: OpenRouterUsageDashboard["thoughty"]["byTask"];
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * The writer's own-key usage per AI task over the dashboard's period: calls, tokens and cost. Calls recorded before
 * Thoughty recorded each call's task show as "Not recorded", with a line saying what that means.
 */
function AiUsageByTask({ rows, language, t }: Readonly<AiUsageByTaskProps>) {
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
              <td>{formatNumber(row.requests, language)}</td>
              <td>{formatNumber(row.totalTokens, language)}</td>
              <td>{formatUsd(row.cost, language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.some((row) => row.task === null) && <p>{t("usageByTaskNotRecorded")}</p>}
    </div>
  );
}

export default AiUsageByTask;
