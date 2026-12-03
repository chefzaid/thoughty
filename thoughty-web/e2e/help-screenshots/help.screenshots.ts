import type { Page } from '@playwright/test';

import { navGroupButton } from '../support/navigation';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { demoFiles } from './demoFiles';
import { composer, describeShots, entryCard, label, type Shot } from './shots';

/**
 * The help centre's screenshots (`npm run help:screenshots`) for getting started, writing, and diaries and tags:
 * each article's view, in English, French and Spanish, light theme, 2x, cropped to what the article talks about, written
 * to `public/help-screenshots/<language>/<id>.webp`. The demo writer's journal (`demoJournal.ts`) and a fixed day
 * keep two runs the same. Search, memories and stats have files of their own beside this one.
 */

/** The composer with a title, a text and a tag, as the writer would type them. */
async function fillComposer(page: Page, language: DemoLanguage, { title, text, tag }: { title: string; text: string; tag: string }) {
  await page.getByLabel(label(language, 'entryTitleLabel')).fill(title);
  await page.getByPlaceholder(label(language, 'whatsOnYourMind')).fill(text);
  const tags = composer(page).getByPlaceholder(label(language, 'tagPickerPlaceholder'));
  await tags.fill(tag);
  await tags.press('Enter');
  // Away from the tag field, so its suggestions close, and the draft saved, so each run shows the same status
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await expect(composer(page).getByText(label(language, 'composerDraftSaved'))).toBeVisible();
}

const WORDS = {
  en: {
    walk: { title: 'Evening walk', text: 'Walked to the old bridge after dinner. The air smelled of rain and cut grass.', tag: 'walks' },
    composer: { title: 'Market morning', text: 'Bought cherries, bread and far too many plants. Talked to the beekeeper about the late spring.', tag: 'weekend' },
    markdown: '## Weekend plan\n\nA slow one, **for once**.\n\n- [x] Repot the basil\n- [ ] Plan the coast trip',
    focus: 'The rain stopped just before sunset. I sat by the window with a cup of tea and watched the street dry, one stone at a time.\n\nIt is strange how a quiet hour can make the whole week feel lighter.',
  },
  fr: {
    walk: { title: 'Balade du soir', text: 'Marché jusqu’au vieux pont après le dîner. L’air sentait la pluie et l’herbe coupée.', tag: 'balades' },
    composer: { title: 'Matin de marché', text: 'Acheté des cerises, du pain et beaucoup trop de plantes. Discuté avec l’apiculteur du printemps tardif.', tag: 'week-end' },
    markdown: '## Le week-end\n\nTranquille, **pour une fois**.\n\n- [x] Rempoter le basilic\n- [ ] Préparer la côte',
    focus: 'La pluie s’est arrêtée juste avant le coucher du soleil. Je me suis assis près de la fenêtre avec un thé et j’ai regardé la rue sécher, pavé après pavé.\n\nC’est étrange comme une heure calme peut alléger toute une semaine.',
  },
  es: {
    walk: { title: 'Paseo de la tarde', text: 'Caminé hasta el puente viejo después de cenar. El aire olía a lluvia y a hierba recién cortada.', tag: 'paseos' },
    composer: { title: 'Mañana de mercado', text: 'Compré cerezas, pan y demasiadas plantas. Hablé con el apicultor de la primavera tardía.', tag: 'fin de semana' },
    markdown: '## Plan del fin de semana\n\nTranquilo, **por una vez**.\n\n- [x] Trasplantar la albahaca\n- [ ] Preparar el viaje a la costa',
    focus: 'La lluvia paró justo antes del atardecer. Me senté junto a la ventana con un té y miré cómo se secaba la calle, piedra a piedra.\n\nEs curioso cómo una hora tranquila puede aligerar toda la semana.',
  },
} as const;

const SHOTS: Record<string, Shot> = {
  'sign-up-form': async (page, language) => {
    await openDemo(page, language, '/register', { startAuthenticated: false });
    await saveHelpScreenshot(page, language, 'sign-up-form', page.locator('.auth-container'), { padding: 16 });
  },
  'welcome-page': async (page, language) => {
    await openDemo(page, language, '/welcome', { config: { onboardingDone: false } });
    await saveHelpScreenshot(page, language, 'welcome-page', page.locator('.welcome-page'), { padding: 24 });
  },
  'menu-data-group': async (page, language) => {
    await openDemo(page, language, '/journal');
    await navGroupButton(page, label(language, 'navGroupData')).click();
    const panel = page.getByRole('navigation').getByRole('button', { name: label(language, 'recycleBin'), exact: true });
    await expect(panel).toBeVisible();
    await saveHelpScreenshot(page, language, 'menu-data-group', [page.getByRole('navigation').first(), panel]);
  },
  'first-entry-composer': async (page, language) => {
    await openDemo(page, language, '/journal');
    await fillComposer(page, language, WORDS[language].walk);
    await saveHelpScreenshot(page, language, 'first-entry-composer', composer(page));
  },
  'composer-overview': async (page, language) => {
    await openDemo(page, language, '/journal');
    await fillComposer(page, language, WORDS[language].composer);
    await composer(page).getByRole('radio', { name: label(language, 'moodLevel4'), exact: true }).check({ force: true });
    await saveHelpScreenshot(page, language, 'composer-overview', composer(page));
  },
  'markdown-editor': async (page, language) => {
    await openDemo(page, language, '/journal');
    await composer(page).getByTitle(label(language, 'markdownDisabled')).click();
    const editor = composer(page).locator('.w-md-editor textarea');
    await editor.fill(WORDS[language].markdown);
    await editor.evaluate((field: HTMLElement) => field.blur());
    await composer(page).getByRole('button', { name: label(language, 'markdownToolbarEditAndPreview') }).click();
    await expect(composer(page).locator('.wmde-markdown').getByRole('heading', { level: 2 })).toBeVisible();
    await saveHelpScreenshot(page, language, 'markdown-editor', composer(page).locator('.w-md-editor'), { padding: 8 });
  },
  'attachments-composer': async (page, language) => {
    await openDemo(page, language, '/journal');
    await fillComposer(page, language, WORDS[language].composer);
    await composer(page).locator('input[type="file"]').setInputFiles(await demoFiles(page, language));
    const previews = composer(page).getByRole('button', { name: label(language, 'previewAttachment') });
    await expect(previews).toHaveCount(2);
    await expect(composer(page).getByRole('img').first()).toBeVisible();
    // The paperclip and the two files waiting under the text
    await saveHelpScreenshot(page, language, 'attachments-composer', [composer(page).getByTitle(label(language, 'attachFiles')), previews.last()], { padding: 12 });
  },
  'dictation-notice': async (page, language) => {
    await openDemo(page, language, '/journal');
    await composer(page).getByRole('button', { name: label(language, 'dictation'), exact: true }).click();
    const notice = composer(page).getByRole('group', { name: label(language, 'dictationNotice') });
    await expect(notice).toBeVisible();
    await saveHelpScreenshot(page, language, 'dictation-notice', [notice, composer(page).getByRole('button', { name: label(language, 'dictation'), exact: true })], { padding: 24 });
  },
  'focus-mode': async (page, language) => {
    await page.setViewportSize({ width: 1024, height: 640 });
    await openDemo(page, language, '/journal');
    await page.getByPlaceholder(label(language, 'whatsOnYourMind')).fill(WORDS[language].focus);
    await composer(page).getByRole('button', { name: label(language, 'focusModeOpen') }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(label(language, 'focusModeGoalLabel')).fill('150');
    await dialog.getByRole('textbox', { name: label(language, 'focusModeTextLabel') }).press('End');
    await saveHelpScreenshot(page, language, 'focus-mode', dialog, { padding: 0 });
  },
  'entry-history': async (page, language) => {
    await openDemo(page, language, '/journal');
    const card = entryCard(page, 2);
    await card.getByRole('button', { name: label(language, 'moreActions') }).click();
    await page.getByRole('menuitem', { name: label(language, 'viewHistory') }).click();
    await expect(card.getByText(`${label(language, 'revision')} #1`)).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'entry-history', card);
  },
  'recycle-bin': async (page, language) => {
    await openDemo(page, language, '/recycle-bin');
    await expect(page.locator('#main-content').getByRole('article')).toBeVisible();
    await saveHelpScreenshot(page, language, 'recycle-bin', page.locator('#main-content'));
  },
  'diaries-page': async (page, language) => {
    await openDemo(page, language, '/diaries');
    await expect(page.getByText(label(language, 'defaultDiary'))).toBeVisible();
    await saveHelpScreenshot(page, language, 'diaries-page', page.locator('#main-content'));
  },
  'tags-page': async (page, language) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await openDemo(page, language, '/tags');
    // The page's header down to the third tag: enough to see every field
    const thirdDelete = page.locator('#main-content').getByRole('button', { name: label(language, 'deleteTag') }).nth(2);
    await expect(thirdDelete).toBeVisible();
    await saveHelpScreenshot(page, language, 'tags-page', [page.locator('.tag-manager-header'), thirdDelete], { padding: 20 });
  },
  'move-to-diary-dialog': async (page, language) => {
    await openDemo(page, language, '/journal');
    await entryCard(page, 1).getByRole('button', { name: label(language, 'moreActions') }).click();
    await page.getByRole('menuitem', { name: label(language, 'moveToDiaryAction') }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'moveToDiaryTitle') });
    await expect(dialog).toBeVisible();
    await saveHelpScreenshot(page, language, 'move-to-diary-dialog', dialog, { padding: 16 });
  },
};

describeShots(SHOTS);
