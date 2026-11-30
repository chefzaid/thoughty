import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getTranslation } from "../../utils/translations";
import AiCredentialPanel from "./AiCredentialPanel";

const aiService = vi.hoisted(() => ({
  getCredentialStatus: vi.fn(),
  updateCredential: vi.fn(),
  removeCredential: vi.fn(),
  getUsageDashboard: vi.fn(),
}));

const {
  getCredentialStatus,
  updateCredential,
  removeCredential,
  getUsageDashboard,
} = aiService;

vi.mock("../../hooks/useAppState", () => ({
  useApiServices: () => ({
    aiService,
  }),
}));

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key}:${Object.values(params).join(",")}` : key;

const personalStatus = {
  hasPersonalKey: true,
  keyHint: "...value",
  source: "personal" as const,
  aiAvailable: true,
};

const dashboard = {
  provider: {
    label: "Personal key",
    usage: 2.5,
    usageDaily: 0.1,
    usageWeekly: 0.7,
    usageMonthly: 1.2,
    limit: 10,
    limitRemaining: 7.5,
    limitReset: "monthly" as const,
    expiresAt: null,
  },
  thoughty: {
    promptTokens: 1200,
    completionTokens: 300,
    reasoningTokens: 40,
    totalTokens: 1500,
    cost: 0.05,
    requests: 4,
    periodDays: 30,
    byTask: [] as { task: "chat" | "tag" | null; requests: number; totalTokens: number; cost: number }[],
  },
};

describe("AiCredentialPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCredentialStatus.mockResolvedValue(personalStatus);
    getUsageDashboard.mockResolvedValue({ data: dashboard, error: null });
    updateCredential.mockResolvedValue({ data: personalStatus, error: null });
    removeCredential.mockResolvedValue({
      data: {
        hasPersonalKey: false,
        keyHint: null,
        source: "server",
        aiAvailable: true,
      },
      error: null,
    });
  });

  it("says when an admin turned AI off for the writer, whichever key is set", async () => {
    getCredentialStatus.mockResolvedValue({ ...personalStatus, aiAvailable: false, accessDisabled: true });
    render(<AiCredentialPanel language="en" t={t} onCredentialChanged={vi.fn()} />);

    expect(await screen.findByText("aiAccessDisabledStatus")).toBeInTheDocument();
    expect(screen.getByText("aiAccessDisabledNotice")).toHaveClass("ai-credential-message", "error");
    expect(screen.queryByText("personalKeyActive")).not.toBeInTheDocument();
  });

  it("shows the masked personal key and token and cost usage", async () => {
    render(<AiCredentialPanel language="en" t={t} onCredentialChanged={vi.fn()} />);

    expect(await screen.findByText("...value")).toBeInTheDocument();
    expect(await screen.findByText("1,500")).toBeInTheDocument();
    expect(screen.getByText("$2.50")).toBeInTheDocument();
    expect(screen.getByText("thoughtyUsagePeriod:30")).toBeInTheDocument();
  });

  it("breaks the writer's own-key usage down per task, in English and French", async () => {
    const byTask = [
      { task: "chat" as const, requests: 3, totalTokens: 1100, cost: 0.04 },
      { task: null, requests: 1, totalTokens: 400, cost: 0.01 },
    ];
    getUsageDashboard.mockResolvedValue({ data: { ...dashboard, thoughty: { ...dashboard.thoughty, byTask } }, error: null });
    const { unmount } = render(
      <AiCredentialPanel language="en" t={(key, params) => getTranslation("en", key, params)} onCredentialChanged={vi.fn()} />,
    );

    const table = await screen.findByRole("table", { name: "By task" });
    expect(within(table).getByRole("row", { name: /Chat/ })).toHaveTextContent("Chat31,100$0.04");
    expect(within(table).getByRole("row", { name: /Not recorded/ })).toHaveTextContent("Not recorded1400$0.01");
    expect(screen.getByText(/calls made before Thoughty recorded the task/)).toBeInTheDocument();
    unmount();

    getUsageDashboard.mockResolvedValue({
      data: { ...dashboard, thoughty: { ...dashboard.thoughty, byTask: byTask.slice(0, 1) } },
      error: null,
    });
    render(<AiCredentialPanel language="fr" t={(key, params) => getTranslation("fr", key, params)} onCredentialChanged={vi.fn()} />);
    const french = await screen.findByRole("table", { name: "Par tâche" });
    expect(within(french).getByRole("row", { name: /Discussion/ })).toHaveTextContent("Discussion31 1000,04 $US");
    expect(screen.queryByText(/Non enregistrée/)).not.toBeInTheDocument();
  });

  it("writes its numbers and costs in the app's language, not the browser's, as Admin › AI usage does", async () => {
    render(
      <AiCredentialPanel language="fr" t={(key, params) => getTranslation("fr", key, params)} onCredentialChanged={vi.fn()} />,
    );

    // French writes "1 500" and "0,05 $US" with no-break spaces, which Testing Library reads as plain ones
    expect(await screen.findByText("1 500")).toBeInTheDocument();
    expect(screen.getByText("1 200")).toBeInTheDocument();
    expect(screen.getByText("0,05 $US")).toBeInTheDocument();
    expect(screen.getByText("2,50 $US")).toBeInTheDocument();
    expect(screen.getByText("7,50 $US")).toBeInTheDocument();
    expect(screen.queryByText("1,500")).not.toBeInTheDocument();
    expect(screen.queryByText(/\$0\.05/)).not.toBeInTheDocument();
  });

  it("shows no task table before any own-key call", async () => {
    render(<AiCredentialPanel language="en" t={t} onCredentialChanged={vi.fn()} />);
    await screen.findByText("...value");

    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("names the key field by its label alone, apart from the show button", async () => {
    render(<AiCredentialPanel language="en" t={t} onCredentialChanged={vi.fn()} />);
    await screen.findByText("...value");

    expect(screen.getByLabelText("openRouterApiKey")).toHaveAccessibleName("openRouterApiKey");
    expect(screen.getByRole("button", { name: "showApiKey" })).toBeInTheDocument();
  });

  it("validates and replaces a personal key without echoing it back", async () => {
    const onCredentialChanged = vi.fn().mockResolvedValue(undefined);
    render(
      <AiCredentialPanel language="en" t={t} onCredentialChanged={onCredentialChanged} />,
    );
    await screen.findByText("...value");

    fireEvent.change(screen.getByLabelText("openRouterApiKey"), {
      target: { value: "sk-or-v1-new-personal-key" },
    });
    fireEvent.click(screen.getByRole("button", { name: /replaceApiKey/ }));

    await waitFor(() => {
      expect(updateCredential).toHaveBeenCalledWith(
        "sk-or-v1-new-personal-key",
      );
      expect(onCredentialChanged).toHaveBeenCalled();
    });
    expect(screen.getByText("apiKeySaved")).toBeInTheDocument();
    expect(screen.getByLabelText("openRouterApiKey")).toHaveValue("");
  });

  it("removes a personal key and falls back to the server status", async () => {
    render(
      <AiCredentialPanel
        language="en"
        t={t}
        onCredentialChanged={vi.fn().mockResolvedValue(undefined)}
      />,
    );
    await screen.findByText("...value");

    fireEvent.click(screen.getByRole("button", { name: /removeApiKey/ }));

    expect(await screen.findByText("serverKeyActive")).toBeInTheDocument();
    expect(removeCredential).toHaveBeenCalled();
    expect(screen.queryByText("usageDashboard")).not.toBeInTheDocument();
  });

  it("does not request usage when no personal key exists", async () => {
    getCredentialStatus.mockResolvedValue({
      hasPersonalKey: false,
      keyHint: null,
      source: "none",
      aiAvailable: false,
    });

    render(<AiCredentialPanel language="en" t={t} onCredentialChanged={vi.fn()} />);

    expect(await screen.findByText("aiUnavailable")).toBeInTheDocument();
    expect(getUsageDashboard).not.toHaveBeenCalled();
  });

  it.each([
    ["en", "apiKeySaveError", "Could not save API key"],
    ["fr", "apiKeySaveError", "Impossible d'enregistrer la clé API"],
    ["fr", "Invalid OpenRouter key", "Invalid OpenRouter key"],
  ] as const)("shows a failed save in %s (%s)", async (language, error, expected) => {
    updateCredential.mockResolvedValue({ data: null, error });
    const translate = (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);
    render(<AiCredentialPanel language={language} t={translate} onCredentialChanged={vi.fn()} />);
    await screen.findByText("...value");

    fireEvent.change(screen.getByLabelText(translate("openRouterApiKey")), { target: { value: "sk-or-v1-bad" } });
    fireEvent.click(screen.getByRole("button", { name: new RegExp(translate("replaceApiKey")) }));

    expect(await screen.findByText(expected)).toBeInTheDocument();
  });
});
