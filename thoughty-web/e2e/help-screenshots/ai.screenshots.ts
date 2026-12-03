import type { Page } from '@playwright/test';

import { routeLocalModelServer } from '../support/localModelServer';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { demoOptions, openDemo, type DemoLanguage } from './demoJournal';
import { composer, describeShots, entryCard, label, type Shot } from './shots';

/**
 * The help centre's screenshots for the AI features (`npm run help:screenshots`): a Get Inspired question, an entry's
 * chat, the dialog of a diary that asks before each request, the AI settings and the writer's own model. The AI's
 * words are canned here, in each language, as a model could have written them about the demo journal.
 */

const WORDS = {
  en: {
    question: 'What small thing made your morning feel unhurried today?',
    chat: [
      { role: 'user', content: 'Why did this walk feel so good?' },
      { role: 'assistant', content: 'You took the long way home and slowed down enough to notice the light on the water. After a busy day, choosing the slower path seems to have given you room to breathe. When did you last give yourself that kind of time?' },
    ],
    draft: 'Long day at work, but the walk home by the river helped. I want to keep doing that on busy days.',
  },
  fr: {
    question: 'Quelle petite chose a rendu votre matinée si paisible aujourd’hui ?',
    chat: [
      { role: 'user', content: 'Pourquoi cette balade m’a-t-elle fait autant de bien ?' },
      { role: 'assistant', content: 'Vous avez pris le chemin de la rivière et ralenti assez pour remarquer la lumière sur l’eau. Après une journée chargée, choisir le chemin le plus lent semble vous avoir laissé de la place pour respirer. Quand vous êtes-vous accordé ce temps-là pour la dernière fois ?' },
    ],
    draft: 'Longue journée de travail, mais le retour par la rivière m’a fait du bien. Je veux continuer les jours chargés.',
  },
  es: {
    question: '¿Qué pequeña cosa hizo que tu mañana fuera tan tranquila hoy?',
    chat: [
      { role: 'user', content: '¿Por qué me sentó tan bien este paseo?' },
      { role: 'assistant', content: 'Volviste a casa por el camino largo y fuiste lo bastante despacio como para fijarte en la luz sobre el agua. Después de un día ajetreado, elegir el camino más lento parece haberte dado espacio para respirar. ¿Cuándo fue la última vez que te diste ese tiempo?' },
    ],
    draft: 'Un día largo en el trabajo, pero volver a casa junto al río me ayudó. Quiero seguir haciéndolo los días ajetreados.',
  },
} as const;

const aiSection = (page: Page, language: DemoLanguage) =>
  page.locator('.profile-section').filter({ has: page.getByRole('heading', { name: label(language, 'aiConfiguration'), exact: true }) });

const SHOTS: Record<string, Shot> = {
  'get-inspired-question': async (page, language) => {
    await openDemo(page, language, '/journal');
    // After the mock API's own routes, so this one answers
    await page.route('**/api/ai/inspiration', (route) => route.fulfill({ json: { question: WORDS[language].question } }));
    await composer(page).getByRole('button', { name: label(language, 'getInspired'), exact: true }).click();
    const panel = page.getByRole('dialog', { name: label(language, 'getInspired') });
    await expect(panel.getByText(WORDS[language].question)).toBeVisible();
    await page.mouse.move(0, 0);
    // The composer with its AI buttons, and the question over it
    await saveHelpScreenshot(page, language, 'get-inspired-question', [composer(page), panel]);
  },
  'ai-entry-chat': async (page, language) => {
    // The chat scrolls to its last message at once rather than smoothly, so every run is taken at the same place
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openDemo(page, language, '/journal');
    await page.route('**/api/ai/history/*', (route) => route.fulfill({ json: { messages: WORDS[language].chat } }));
    const card = entryCard(page, 2);
    // The journal behind the dialog shows through its corners, blurred, wherever the click scrolled it: wait for its
    // Markdown entries to render first (each shows its plain text until then, then grows), or the click lands on
    // a journal that moves afterwards (or is retried from another scroll position) and the corners change
    await expect(card).toBeVisible();
    await expect(page.locator('.markdown-content[aria-busy="true"]')).toHaveCount(0);
    await card.getByRole('button', { name: label(language, 'discussThisEntry') }).click();
    await card.getByRole('menuitem', { name: label(language, 'discussEntry') }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'aiChat') });
    await expect(dialog.getByText(WORDS[language].chat[1].content)).toBeVisible();
    await dialog.getByRole('textbox').blur();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'ai-entry-chat', dialog, { padding: 0 });
  },
  'ai-consent-dialog': async (page, language) => {
    const diaries = demoOptions(language).diaries!.map((diary) => (diary.id === 1 ? { ...diary, aiMode: 'ask' as const } : diary));
    await openDemo(page, language, '/journal?diary=1', { diaries, config: { openRouterModel: 'openai/gpt-4o-mini' } });
    await page.getByPlaceholder(label(language, 'whatsOnYourMind')).fill(WORDS[language].draft);
    await composer(page).getByRole('button', { name: label(language, 'fixWriting'), exact: true }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'aiConsentTitle') });
    await expect(dialog.getByText(WORDS[language].draft)).toBeVisible();
    await saveHelpScreenshot(page, language, 'ai-consent-dialog', dialog, { padding: 0 });
  },
  'ai-configuration': async (page, language) => {
    await openDemo(page, language, '/profile');
    const section = aiSection(page, language);
    await expect(section.getByText(label(language, 'serverKeyActive'))).toBeVisible();
    // From the section's title down to the task models, without the writer's own model below them
    await saveHelpScreenshot(page, language, 'ai-configuration', [section.locator('.section-header'), section.locator('.ai-task-models')], { padding: 16 });
  },
  'local-model-panel': async (page, language) => {
    await routeLocalModelServer(page, { models: ['llama3.2:latest'] });
    await openDemo(page, language, '/profile');
    const panel = aiSection(page, language).locator('.local-model-panel');
    await panel.getByLabel(label(language, 'localModelAddress')).fill('http://localhost:11434/v1');
    await panel.getByLabel(label(language, 'localModelModel')).fill('llama3.2:latest');
    await panel.getByRole('button', { name: label(language, 'localModelTest') }).click();
    await expect(panel.locator('output')).toContainText('llama3.2:latest');
    await saveHelpScreenshot(page, language, 'local-model-panel', panel, { padding: 12 });
  },
};

describeShots(SHOTS);
