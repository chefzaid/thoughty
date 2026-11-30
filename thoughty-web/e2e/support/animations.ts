import type { Page } from '@playwright/test';

/**
 * Resolves once no finite CSS animation or transition is running in the page, waiting again for any
 * that start meanwhile. Endless ones (spinners) are left alone: they never settle.
 */
export async function settleAnimations(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const running = () =>
      document.getAnimations().filter((animation) =>
        animation.playState === 'running' && Number.isFinite(Number(animation.effect?.getComputedTiming().endTime)));
    for (let pending = running(); pending.length > 0; pending = running()) {
      await Promise.all(pending.map((animation) => animation.finished.catch(() => undefined)));
    }
  });
}
