import type { Page } from '@playwright/test';

import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots for AI's readings of the journal (`npm run help:screenshots`): the tone, mood and
 * subjects at the end of Stats, and a pair of likely duplicates. The AI's words are canned here, in each language,
 * as a model could have written them about the demo journal.
 */

const WORDS = {
  en: {
    toneMood: {
      dominantMood: 'content', dominantTone: 'reflective',
      moodBreakdown: { content: 3, calm: 1, tired: 1 }, toneBreakdown: { reflective: 3, hopeful: 2 },
      analyzedEntries: 5,
      summary: 'Mostly calm, grateful days around the garden and long walks, with one tiring day at work.',
    },
    subjects: {
      subjectBreakdown: { 'the garden': 2, walks: 1, 'travel plans': 1, work: 1 },
      analyzedEntries: 5,
      summary: 'The garden and slow mornings come back most, with the coast trip being planned.',
    },
    duplicates: {
      reason: 'Both entries plan the same coast trip: three days by train and the lighthouse at sunrise.',
      first: { id: 3, date: '2026-05-12', title: 'Planning the coast trip', content: 'Three days, two trains, one small backpack. I want to see the lighthouse at sunrise this time.', tags: ['plans', 'trip'] },
      second: { id: 7, date: '2026-05-06', title: 'Coast trip?', content: 'Thinking of three days by the sea, by train. The lighthouse at sunrise, finally.', tags: ['trip'] },
    },
  },
  fr: {
    toneMood: {
      dominantMood: 'serein', dominantTone: 'réfléchi',
      moodBreakdown: { serein: 3, calme: 1, fatigué: 1 }, toneBreakdown: { réfléchi: 3, confiant: 2 },
      analyzedEntries: 5,
      summary: 'Des journées surtout calmes et reconnaissantes, autour du jardin et des balades, avec une journée de travail fatigante.',
    },
    subjects: {
      subjectBreakdown: { 'le jardin': 2, balades: 1, 'projets de voyage': 1, travail: 1 },
      analyzedEntries: 5,
      summary: 'Le jardin et les matins tranquilles reviennent le plus, avec le voyage sur la côte en préparation.',
    },
    duplicates: {
      reason: 'Les deux entrées préparent le même voyage sur la côte : trois jours en train et le phare au lever du soleil.',
      first: { id: 3, date: '2026-05-12', title: 'Préparer le voyage sur la côte', content: 'Trois jours, deux trains, un petit sac à dos. Cette fois, je veux voir le phare au lever du soleil.', tags: ['projets', 'voyage'] },
      second: { id: 7, date: '2026-05-06', title: 'La côte ?', content: 'J’envisage trois jours au bord de la mer, en train. Le phare au lever du soleil, enfin.', tags: ['voyage'] },
    },
  },
  es: {
    toneMood: {
      dominantMood: 'satisfacción', dominantTone: 'reflexivo',
      moodBreakdown: { satisfacción: 3, calma: 1, cansancio: 1 }, toneBreakdown: { reflexivo: 3, esperanzado: 2 },
      analyzedEntries: 5,
      summary: 'Días sobre todo tranquilos y agradecidos, en torno al huerto y los paseos largos, con un día cansado en el trabajo.',
    },
    subjects: {
      subjectBreakdown: { 'el huerto': 2, paseos: 1, 'planes de viaje': 1, trabajo: 1 },
      analyzedEntries: 5,
      summary: 'El huerto y las mañanas tranquilas son lo que más vuelve, con el viaje a la costa en preparación.',
    },
    duplicates: {
      reason: 'Las dos entradas preparan el mismo viaje a la costa: tres días en tren y el faro al amanecer.',
      first: { id: 3, date: '2026-05-12', title: 'Preparar el viaje a la costa', content: 'Tres días, dos trenes, una mochila pequeña. Esta vez quiero ver el faro al amanecer.', tags: ['planes', 'viaje'] },
      second: { id: 7, date: '2026-05-06', title: '¿La costa?', content: 'Pienso en tres días junto al mar, en tren. El faro al amanecer, por fin.', tags: ['viaje'] },
    },
  },
} as const;

/** Adds the canned readings to the stats the mock API answers with, in the page, before the app asks for them. */
async function withReadings(page: Page, language: DemoLanguage) {
  await page.addInitScript(({ toneMood, subjects }) => {
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const response = await original(input, init);
      const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
      if (url.pathname !== '/api/stats' || !response.ok) return response;
      const stats = await response.json();
      return new Response(JSON.stringify({ ...stats, toneMoodAnalysis: toneMood, subjectAnalysis: subjects }), {
        status: response.status, headers: response.headers,
      });
    };
  }, { toneMood: WORDS[language].toneMood, subjects: WORDS[language].subjects });
}

const SHOTS: Record<string, Shot> = {
  'stats-ai-readings': async (page, language) => {
    await withReadings(page, language);
    await openDemo(page, language, '/stats');
    const tone = page.locator('.tone-mood-card');
    const subjects = page.locator('.subject-insights-card');
    await expect(tone.getByText(WORDS[language].toneMood.summary)).toBeVisible();
    await expect(subjects.getByText(WORDS[language].subjects.summary)).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'stats-ai-readings', [tone, subjects], { padding: 8 });
  },
  'duplicates-dialog': async (page, language) => {
    await openDemo(page, language, '/journal');
    const { reason, first, second } = WORDS[language].duplicates;
    // After the mock API's own routes, so this one answers
    await page.route('**/api/ai/duplicates', (route) => route.fulfill({
      json: {
        analyzedEntries: 6, totalEntries: 6, truncated: false,
        groups: [{ confidence: 91, reason, entries: [first, second].map((entry) => ({ ...entry, index: 1, diaryId: 2 })) }],
      },
    }));
    await page.getByRole('button', { name: label(language, 'findDuplicates'), exact: true }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'duplicateScanTitle') });
    await expect(dialog.getByText(reason)).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'duplicates-dialog', dialog, { padding: 0 });
  },
};

describeShots(SHOTS);
