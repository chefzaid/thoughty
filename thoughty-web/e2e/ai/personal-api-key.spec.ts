import type { Page } from "@playwright/test";

import AxeBuilder from "../support/axe";
import { expect, test } from '../support/test';
import { setupMockApp } from "../support/mockApp";

const axeViolations = async (page: Page) => {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .include(".ai-usage-dashboard")
    .analyze();
  return results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));
};

test.describe("Personal OpenRouter key", () => {
  test("saves a write-only key, shows usage, and restores server fallback on removal", async ({
    page,
  }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true });

    await page.goto("/profile");
    await expect(page.getByText("Using the server key")).toBeVisible();

    await page
      .getByLabel("OpenRouter API key")
      .fill("sk-or-v1-playwright-personal-key");
    await page.getByRole("button", { name: "Save key" }).click();

    await expect(page.getByText("Personal key active")).toBeVisible();
    await expect(page.getByText("Usage dashboard")).toBeVisible();
    await expect(page.getByText("1,500")).toBeVisible();
    await expect(page.getByText("$3.75")).toBeVisible();
    // Per task, the writer's own rows only, with the calls from before tasks were recorded last
    const tasks = page.getByRole("table", { name: "By task" });
    await expect(tasks.getByRole("row", { name: /Chat/ })).toContainText("1,000");
    await expect(tasks.getByRole("row", { name: /Not recorded/ })).toContainText("$0.0050");
    await expect(page.getByText(/calls made before Thoughty recorded the task/)).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    expect(state.lastOpenRouterKeyPayload).toEqual({
      apiKey: "sk-or-v1-playwright-personal-key",
    });

    await page.getByRole("button", { name: "Remove key" }).click();

    await expect(page.getByText("Using the server key")).toBeVisible();
    await expect(page.getByText("Usage dashboard")).toBeHidden();
    expect(state.personalOpenRouterKey).toBeNull();
  });

  test("shows the usage per task in French, dark, at a phone's width", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setupMockApp(page, { startAuthenticated: true, config: { language: "fr", theme: "dark" } });
    await page.goto("/profile");

    await page.getByLabel("Clé API OpenRouter").fill("sk-or-v1-playwright-personal-key");
    await page.getByRole("button", { name: "Enregistrer la clé" }).click();

    const tasks = page.getByRole("table", { name: "Par tâche" });
    // Its numbers follow the browser's locale, as the rest of the dashboard does
    await expect(tasks.getByRole("row", { name: /Discussion/ })).toContainText(/1[,\s\u202f]000/);
    await expect(tasks.getByRole("row", { name: /Non enregistrée/ })).toBeVisible();
    await expect(page.getByText(/avant que Thoughty n’enregistre la tâche/)).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});
