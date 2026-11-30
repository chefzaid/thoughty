import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import type { Locator, Page } from '@playwright/test';

import { settleAnimations } from '../support/animations';
import type { DemoLanguage } from './demoJournal';

/** Where the help centre reads its screenshots from (`helpScreenshotSrc` in src/components/HelpCentre/helpLinks.ts). */
const OUTPUT_DIR = resolve(import.meta.dirname, '../../public/help-screenshots');
const WEBP_QUALITY = 0.82;

/**
 * The region to keep, in page coordinates: a box around one element or the union of several (wherever the page
 * is scrolled), with some room around it.
 */
async function regionOf(page: Page, targets: readonly Locator[], padding: number) {
  await targets[0]!.scrollIntoViewIfNeeded();
  const boxes = await Promise.all(targets.map((target) => target.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.x + window.scrollX, y: rect.y + window.scrollY, width: rect.width, height: rect.height };
  })));
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const left = Math.max(0, Math.min(...boxes.map((box) => box.x)) - padding);
  const top = Math.max(0, Math.min(...boxes.map((box) => box.y)) - padding);
  const right = Math.min(pageWidth, Math.max(...boxes.map((box) => box.x + box.width)) + padding);
  const bottom = Math.max(...boxes.map((box) => box.y + box.height)) + padding;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Encodes a PNG as WebP in the page's own Chromium (no image tool needed), returning the WebP bytes. */
async function toWebp(page: Page, png: Buffer): Promise<Buffer> {
  const base64 = await page.evaluate(async ({ data, quality }) => {
    const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
    const webp = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/webp', quality })).arrayBuffer());
    let binary = '';
    for (const byte of webp) binary += String.fromCharCode(byte);
    return btoa(binary);
  }, { data: png.toString('base64'), quality: WEBP_QUALITY });
  return Buffer.from(base64, 'base64');
}

/**
 * Saves the help screenshot `id` in `language`: the region around `targets`, at the page's device scale
 * factor, as `public/help-screenshots/<language>/<id>.webp`. Carets and animations are stilled so two runs
 * draw the same pixels, and the region is measured only once the page's animations have ended: a box read
 * while it still moves in (a menu group's panel slides down 0.25rem as it opens) gives a crop a pixel off,
 * by however far its animation had run, which the screenshot itself (taken with animations finished) does not show.
 */
export async function saveHelpScreenshot(
  page: Page,
  language: DemoLanguage,
  id: string,
  targets: Locator | readonly Locator[],
  { padding = 12 }: { readonly padding?: number } = {},
): Promise<void> {
  await settleAnimations(page);
  const region = await regionOf(page, Array.isArray(targets) ? targets : [targets as Locator], padding);
  // Within the window, as it is (a dialog fixed to the window stays where it was measured); taller, over the whole page
  const scroll = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY, height: window.innerHeight }));
  const inWindow = region.y >= scroll.y && region.y + region.height <= scroll.y + scroll.height;
  const clip = inWindow ? { ...region, x: region.x - scroll.x, y: region.y - scroll.y } : region;
  const png = await page.screenshot({ fullPage: !inWindow, clip, animations: 'disabled', caret: 'hide', scale: 'device' });
  const file = resolve(OUTPUT_DIR, language, `${id}.webp`);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, await toWebp(page, png));
}
