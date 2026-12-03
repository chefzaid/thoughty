import type { Page } from '@playwright/test';

import type { DemoLanguage } from './demoJournal';

/** The two files' names and the list's text, in each language. */
const FILES: Record<DemoLanguage, { readonly picture: string; readonly list: string; readonly text: string }> = {
  en: { picture: 'vegetable-patch.png', list: 'seeds-to-sow.txt', text: 'Seeds to sow in May\n- Green beans\n- Courgettes\n- Nasturtiums\n' },
  fr: { picture: 'potager.png', list: 'graines-a-semer.txt', text: 'Graines à semer en mai\n- Haricots verts\n- Courgettes\n- Capucines\n' },
  es: { picture: 'huerto.png', list: 'semillas-para-sembrar.txt', text: 'Semillas para sembrar en mayo\n- Judías verdes\n- Calabacines\n- Capuchinas\n' },
};

/**
 * A garden "photo" drawn in the page (sky, sun, hills and rows of seedlings; no real photo, no person) and a
 * seed list as a text file, named in the language, for the attachments screenshot.
 */
export async function demoFiles(page: Page, language: DemoLanguage) {
  const png = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(960, 640);
    const context = canvas.getContext('2d')!;
    const sky = context.createLinearGradient(0, 0, 0, 400);
    sky.addColorStop(0, '#93c5fd');
    sky.addColorStop(1, '#fde68a');
    context.fillStyle = sky;
    context.fillRect(0, 0, 960, 640);
    context.fillStyle = '#fbbf24';
    context.beginPath();
    context.arc(760, 150, 70, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#4d7c0f';
    context.beginPath();
    context.ellipse(250, 430, 420, 140, 0, Math.PI, 0);
    context.ellipse(760, 450, 380, 120, 0, Math.PI, 0);
    context.fill();
    context.fillStyle = '#78350f';
    context.fillRect(0, 430, 960, 210);
    for (let row = 0; row < 4; row += 1) {
      for (let plant = 0; plant < 12; plant += 1) {
        const x = 40 + plant * 78 + (row % 2) * 30;
        const y = 470 + row * 45;
        context.fillStyle = row % 2 ? '#22c55e' : '#16a34a';
        context.beginPath();
        context.ellipse(x - 10, y, 14, 7, -0.6, 0, Math.PI * 2);
        context.ellipse(x + 10, y, 14, 7, 0.6, 0, Math.PI * 2);
        context.fill();
      }
    }
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  });
  return [
    { name: FILES[language].picture, mimeType: 'image/png', buffer: Buffer.from(png, 'base64') },
    { name: FILES[language].list, mimeType: 'text/plain', buffer: Buffer.from(FILES[language].text) },
  ];
}
