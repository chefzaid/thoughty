import type { Page } from '@playwright/test';

/**
 * Each page of the main navigation and the group it sits under, as the app labels them in English,
 * French and Spanish (the profile sits apart, beside the log out button). The Admin group is an admin's alone.
 */
export const NAV_GROUP_OF_PAGE = {
  Journal: 'Journaling',
  Memoir: 'Journaling',
  Tasks: 'Journaling',
  Feed: 'Social',
  Messages: 'Social',
  People: 'Social',
  Stats: 'Insights',
  'Year in review': 'Insights',
  'Life tracking': 'Insights',
  'Manage Diaries': 'Data',
  Tags: 'Data',
  'Import/Export': 'Data',
  'Recycle bin': 'Data',
  Moderation: 'Admin',
  'AI models': 'Admin',
  'AI usage': 'Admin',
  'AI access': 'Admin',
  'App settings': 'Admin',
} as const;

export const NAV_GROUP_OF_PAGE_FR = {
  Journal: 'Écriture',
  Mémoires: 'Écriture',
  Tâches: 'Écriture',
  'Fil public': 'Social',
  Messages: 'Social',
  Personnes: 'Social',
  Statistiques: 'Analyses',
  'Bilan de l’année': 'Analyses',
  'Suivi de vie': 'Analyses',
  'Gérer les journaux': 'Données',
  Tags: 'Données',
  'Import/Export': 'Données',
  Corbeille: 'Données',
  Modération: 'Administration',
  'Modèles d’IA': 'Administration',
  'Utilisation de l’IA': 'Administration',
  'Accès à l’IA': 'Administration',
  'Réglages de l’app': 'Administration',
} as const;

export const NAV_GROUP_OF_PAGE_ES = {
  Diario: 'Escritura',
  Memorias: 'Escritura',
  Tareas: 'Escritura',
  Feed: 'Social',
  Mensajes: 'Social',
  Personas: 'Social',
  Estadísticas: 'Análisis',
  'Resumen del año': 'Análisis',
  'Seguimiento vital': 'Análisis',
  'Gestionar diarios': 'Datos',
  Etiquetas: 'Datos',
  'Importar/Exportar': 'Datos',
  Papelera: 'Datos',
  Moderación: 'Administración',
  'Modelos de IA': 'Administración',
  'Uso de la IA': 'Administración',
  'Acceso a la IA': 'Administración',
  'Configuración de la aplicación': 'Administración',
} as const;

export type NavPage = keyof typeof NAV_GROUP_OF_PAGE;
export type NavPageFr = keyof typeof NAV_GROUP_OF_PAGE_FR;
export type NavPageEs = keyof typeof NAV_GROUP_OF_PAGE_ES;

/** The button of a navigation group, by its label. */
export function navGroupButton(page: Page, group: string) {
  return page.getByRole('navigation').getByRole('button', { name: group, exact: true });
}

/** Opens a page from the main navigation: its group first (unless already open), then the page. */
export async function goToView(page: Page, label: NavPage): Promise<void>;
export async function goToView(page: Page, label: NavPageFr, language: 'fr'): Promise<void>;
export async function goToView(page: Page, label: NavPageEs, language: 'es'): Promise<void>;
export async function goToView(page: Page, label: NavPage | NavPageFr | NavPageEs, language: 'en' | 'fr' | 'es' = 'en'): Promise<void> {
  const groups: Record<string, string> = { en: NAV_GROUP_OF_PAGE, fr: NAV_GROUP_OF_PAGE_FR, es: NAV_GROUP_OF_PAGE_ES }[language];
  const group = groups[label] as string;
  const groupButton = navGroupButton(page, group);
  if (await groupButton.getAttribute('aria-expanded') !== 'true') {
    await groupButton.click();
  }
  await page.getByRole('navigation').getByRole('button', { name: label, exact: true }).click();
}
