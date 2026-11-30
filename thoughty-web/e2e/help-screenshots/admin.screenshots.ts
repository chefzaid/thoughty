import type { components } from '../../src/generated/openapi';
import { defaultAiTasks } from '../support/mockApp.admin';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openSocial, WRITERS } from './demoSocial';
import { describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots of the Admin area's AI pages (`npm run help:screenshots`), over the social demo
 * (`demoSocial.ts`) with Robin as an admin: a task whose model Robin chose, thirty days of AI usage, and Maya,
 * whose AI Robin turned off.
 */

type AdminAiUsage = components['schemas']['AdminAiUsageResponseDto'];

const NOTE = {
  en: 'Hundreds of rephrasings an hour from a script. Wrote to her on May 12.',
  fr: 'Des centaines de reformulations par heure depuis un script. Écrit le 12 mai.',
} as const;

/** Chat runs with Claude 3.5 Haiku since Robin chose it, the server's GPT-4o mini without. */
function tasks() {
  return defaultAiTasks().map((task) => (task.task === 'chat'
    ? {
        ...task,
        model: 'anthropic/claude-3.5-haiku',
        source: 'override' as const,
        override: { model: 'anthropic/claude-3.5-haiku', updatedAt: '2026-05-12T09:20:00.000Z', updatedBy: 'robin' },
      }
    : task));
}

const usage = (requests: number, promptTokens: number, completionTokens: number, cost: number) => ({
  requests, promptTokens, completionTokens, reasoningTokens: 0, totalTokens: promptTokens + completionTokens, cost,
});

/** Thirty days of AI usage: mostly the server's key on GPT-4o mini, some chats on Claude. */
const MONTH: AdminAiUsage = {
  days: 30,
  since: '2026-04-14T08:30:00.000Z',
  totals: usage(412, 386_200, 61_400, 0.1824),
  byModel: [
    { model: 'openai/gpt-4o-mini', ...usage(371, 341_900, 48_100, 0.0805) },
    { model: 'anthropic/claude-3.5-haiku', ...usage(41, 44_300, 13_300, 0.1019) },
  ],
  byKey: [
    { key: 'server', ...usage(389, 362_000, 57_000, 0.1679) },
    { key: 'personal', ...usage(23, 24_200, 4_400, 0.0145) },
  ],
  topWriters: [
    { id: WRITERS.maya.id, username: WRITERS.maya.username, aiDisabled: true, requests: 198, totalTokens: 231_400, cost: 0.0611 },
    { id: WRITERS.sam.id, username: WRITERS.sam.username, aiDisabled: false, requests: 61, totalTokens: 58_900, cost: 0.0208 },
  ],
};

const SHOTS: Record<string, Shot> = {
  'admin-ai-models': async (page, language) => {
    await openSocial(page, language, '/admin/ai-models', { moderation: { isAdmin: true, ai: { tasks: tasks() } } });
    const card = page.locator('.admin-model').filter({ hasText: 'anthropic/claude-3.5-haiku' });
    await expect(card.getByRole('button', { name: label(language, 'adminModelClear') })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'admin-ai-models', card, { padding: 12 });
  },
  'admin-ai-usage': async (page, language) => {
    await openSocial(page, language, '/admin/ai-usage', { moderation: { isAdmin: true, ai: { usage: { 30: MONTH } } } });
    const totals = page.locator('.admin-totals');
    const byModel = page.locator('.admin-table').filter({ hasText: label(language, 'adminUsageByModel') });
    await expect(byModel).toContainText('anthropic/claude-3.5-haiku');
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'admin-ai-usage', [page.locator('.admin-periods'), totals, byModel], { padding: 12 });
  },
  'admin-ai-access': async (page, language) => {
    await openSocial(page, language, '/admin/ai-access', {
      moderation: {
        isAdmin: true,
        ai: {
          disabled: [{ ...WRITERS.maya, aiDisabledAt: '2026-05-12T09:30:00.000Z', note: NOTE[language], disabledBy: 'robin' }],
        },
      },
    });
    const writer = page.locator('.admin-writers .admin-writer').first();
    await expect(writer.getByRole('button', { name: label(language, 'adminAccessTurnOn') })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'admin-ai-access', page.locator('.admin-card').nth(1), { padding: 12 });
  },
};

describeShots(SHOTS);
