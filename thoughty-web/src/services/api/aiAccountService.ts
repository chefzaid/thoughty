import type { components } from "../../generated/openapi";
import { requestJson, requestOptionalJson } from "./base";
import type {
  AiApiResult,
  AiAuthFetch,
  OpenRouterCredentialStatus,
  OpenRouterUsageDashboard,
} from "./aiTypes";

/** An OpenRouter model the user can pick for an AI task. */
export type AiModel = components["schemas"]["AiModelDto"];

/** The account's AI setup: available models, the OpenRouter key and usage. */
export const createAiAccountService = (authFetch: AiAuthFetch) => {
  const fetchModels = async (): Promise<AiModel[]> => {
    const data = await requestOptionalJson<AiModel[]>(
      authFetch("/api/ai/models"),
      "Error fetching models",
    );
    return Array.isArray(data) ? data : [];
  };

  const getCredentialStatus = (): Promise<OpenRouterCredentialStatus | null> =>
    requestOptionalJson<OpenRouterCredentialStatus>(
      authFetch("/api/ai/credentials"),
      "Error loading OpenRouter credential status",
    );

  const updateCredential = (
    apiKey: string,
  ): Promise<AiApiResult<OpenRouterCredentialStatus>> =>
    requestJson<OpenRouterCredentialStatus>(
      authFetch("/api/ai/credentials", {
        method: "PUT",
        body: JSON.stringify({ apiKey }),
      }),
      "apiKeySaveError",
    );

  const removeCredential = (): Promise<AiApiResult<OpenRouterCredentialStatus>> =>
    requestJson<OpenRouterCredentialStatus>(
      authFetch("/api/ai/credentials", { method: "DELETE" }),
      "apiKeyRemoveError",
    );

  const getUsageDashboard = (): Promise<AiApiResult<OpenRouterUsageDashboard>> =>
    requestJson<OpenRouterUsageDashboard>(
      authFetch("/api/ai/usage"),
      "Could not load usage",
    );

  return {
    fetchModels,
    getCredentialStatus,
    updateCredential,
    removeCredential,
    getUsageDashboard,
  };
};
