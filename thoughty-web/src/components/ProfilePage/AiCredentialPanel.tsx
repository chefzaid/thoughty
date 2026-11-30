import { useCallback, useEffect, useState } from "react";
import type {
  OpenRouterCredentialStatus,
  OpenRouterUsageDashboard,
} from "../../services/api";
import { useApiServices } from "../../hooks/useAppState";
import { formatNumber, formatUsd } from "../../utils/numberFormat";
import type { Language } from "../../utils/translations";
import AiUsageByTask from "./AiUsageByTask";
import type { TranslationFunction } from "./types";
import "./AiCredentialPanel.css";

interface AiCredentialPanelProps {
  /** The interface language its numbers and costs are written in, as on Admin › AI usage. */
  language: Language;
  t: TranslationFunction;
  onCredentialChanged: () => Promise<void>;
}

function AiCredentialPanel({
  language,
  t,
  onCredentialChanged,
}: Readonly<AiCredentialPanelProps>) {
  const { aiService } = useApiServices();
  const [status, setStatus] = useState<OpenRouterCredentialStatus | null>(null);
  const [usage, setUsage] = useState<OpenRouterUsageDashboard | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingUsage, setLoadingUsage] = useState(false);
  const [message, setMessage] = useState<{
    kind: "error" | "success";
    text: string;
  } | null>(null);

  const loadUsage = useCallback(async () => {
    setLoadingUsage(true);
    const result = await aiService.getUsageDashboard();
    setUsage(result.data);
    setLoadingUsage(false);
    if (result.error)
      setMessage({ kind: "error", text: t("usageUnavailable") });
  }, [aiService, t]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const nextStatus = await aiService.getCredentialStatus();
      if (!active) return;
      setStatus(nextStatus);
      if (nextStatus?.hasPersonalKey) await loadUsage();
    })();
    return () => {
      active = false;
    };
  }, [aiService, loadUsage]);

  const saveCredential = async () => {
    if (!apiKey.trim()) return;
    setBusy(true);
    setMessage(null);
    const result = await aiService.updateCredential(apiKey.trim());
    setBusy(false);
    if (!result.data) {
      setMessage({ kind: "error", text: t(result.error || "apiKeySaveError") });
      return;
    }
    setStatus(result.data);
    setApiKey("");
    setShowKey(false);
    setMessage({ kind: "success", text: t("apiKeySaved") });
    await Promise.all([loadUsage(), onCredentialChanged()]);
  };

  const removeCredential = async () => {
    setBusy(true);
    setMessage(null);
    const result = await aiService.removeCredential();
    setBusy(false);
    if (!result.data) {
      setMessage({
        kind: "error",
        text: t(result.error || "apiKeyRemoveError"),
      });
      return;
    }
    setStatus(result.data);
    setUsage(null);
    setMessage({ kind: "success", text: t("apiKeyRemoved") });
    await onCredentialChanged();
  };

  const count = (value: number) => formatNumber(value, language);
  const cost = (value: number) => formatUsd(value, language);
  const statusLabels = { personal: "personalKeyActive", server: "serverKeyActive", none: "aiUnavailable" };
  // An admin turning AI off for the writer comes before any key
  const statusLabel = status?.accessDisabled ? t("aiAccessDisabledStatus") : t(statusLabels[status?.source ?? 'none']);

  return (
    <div className="ai-credential-panel">
      <div className="ai-credential-heading">
        <div>
          <h3 className="ai-credential-title">{t("openRouterApiKey")}</h3>
          <div className={`ai-credential-status ${status?.accessDisabled ? "none" : status?.source || "none"}`}>
            <span className="ai-status-dot" aria-hidden="true" />
            <span>{statusLabel}</span>
            {status?.keyHint && <code>{status.keyHint}</code>}
          </div>
        </div>
        <a
          href="https://openrouter.ai/settings/keys"
          target="_blank"
          rel="noreferrer"
        >
          {t("createOpenRouterKey")}
          <span className="codicon codicon-link-external" aria-hidden="true" />
        </a>
      </div>

      {status?.accessDisabled && (
        <p className="ai-credential-message error">{t("aiAccessDisabledNotice")}</p>
      )}

      <div className="ai-key-controls">
        <div className="ai-key-input-wrap">
          <label className="sr-only" htmlFor="profile-openrouter-key">{t("openRouterApiKey")}</label>
          <input
            id="profile-openrouter-key"
            type={showKey ? "text" : "password"}
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            placeholder={
              status?.hasPersonalKey
                ? t("replaceApiKey")
                : t("openRouterKeyPlaceholder")
            }
            autoComplete="off"
            spellCheck={false}
            disabled={busy}
          />
          <button
            type="button"
            className="ai-key-visibility"
            onClick={() => setShowKey((visible) => !visible)}
            title={showKey ? t("hideApiKey") : t("showApiKey")}
            aria-label={showKey ? t("hideApiKey") : t("showApiKey")}
          >
            <span
              className={`codicon codicon-${showKey ? "eye-closed" : "eye"}`}
              aria-hidden="true"
            />
          </button>
        </div>
        <button
          type="button"
          className="profile-primary-action"
          onClick={saveCredential}
          disabled={busy || !apiKey.trim()}
        >
          <span className="codicon codicon-key" aria-hidden="true" />
          {status?.hasPersonalKey ? t("replaceApiKey") : t("saveApiKey")}
        </button>
        {status?.hasPersonalKey && (
          <button
            type="button"
            className="profile-danger-action"
            onClick={removeCredential}
            disabled={busy}
          >
            <span className="codicon codicon-trash" aria-hidden="true" />
            {t("removeApiKey")}
          </button>
        )}
      </div>

      {message && (
        <output className={`ai-credential-message ${message.kind}`}>
          {message.text}
        </output>
      )}

      {status?.hasPersonalKey && (
        <div className="ai-usage-dashboard">
          <div className="ai-usage-heading">
            <div>
              <h3>{t("usageDashboard")}</h3>
              <span>
                {t("thoughtyUsagePeriod", {
                  days: usage?.thoughty.periodDays ?? 30,
                })}
              </span>
            </div>
            <button
              type="button"
              onClick={loadUsage}
              disabled={loadingUsage}
              title={t("refreshUsage")}
              aria-label={t("refreshUsage")}
            >
              <span
                className={`codicon codicon-refresh${loadingUsage ? " codicon-modifier-spin" : ""}`}
                aria-hidden="true"
              />
            </button>
          </div>

          {usage && (
            <>
              <dl className="ai-usage-grid">
                <div>
                  <dt>{t("totalTokens")}</dt>
                  <dd>{count(usage.thoughty.totalTokens)}</dd>
                </div>
                <div>
                  <dt>{t("promptTokens")}</dt>
                  <dd>{count(usage.thoughty.promptTokens)}</dd>
                </div>
                <div>
                  <dt>{t("completionTokens")}</dt>
                  <dd>{count(usage.thoughty.completionTokens)}</dd>
                </div>
                <div>
                  <dt>{t("thoughtyCost")}</dt>
                  <dd>{cost(usage.thoughty.cost)}</dd>
                </div>
                <div>
                  <dt>{t("reasoningTokens")}</dt>
                  <dd>{count(usage.thoughty.reasoningTokens)}</dd>
                </div>
                <div>
                  <dt>{t("requests")}</dt>
                  <dd>{count(usage.thoughty.requests)}</dd>
                </div>
              </dl>
              <AiUsageByTask
                rows={usage.thoughty.byTask}
                language={language}
                t={t}
              />
              <div className="ai-provider-usage">
                <h4>{usage.provider.label || t("openRouterKeyUsage")}</h4>
                <dl>
                  <div>
                    <dt>{t("allTimeCost")}</dt>
                    <dd>{cost(usage.provider.usage)}</dd>
                  </div>
                  <div>
                    <dt>{t("monthlyCost")}</dt>
                    <dd>{cost(usage.provider.usageMonthly)}</dd>
                  </div>
                  <div>
                    <dt>{t("dailyCost")}</dt>
                    <dd>{cost(usage.provider.usageDaily)}</dd>
                  </div>
                  <div>
                    <dt>{t("remainingLimit")}</dt>
                    <dd>
                      {usage.provider.limitRemaining == null
                        ? t("unlimited")
                        : cost(usage.provider.limitRemaining)}
                    </dd>
                  </div>
                </dl>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default AiCredentialPanel;
