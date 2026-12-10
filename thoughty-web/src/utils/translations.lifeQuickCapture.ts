import type { Language } from './translations';

/**
 * Life tracking slice 16 (ADR 0029 › Check-ins): quick capture logging a metric's value for its current period or a
 * log item, beside the one-line note.
 */
export type LifeQuickCaptureTranslationKey =
  | 'quickCaptureWhat'
  | 'quickCaptureMode_note'
  | 'quickCaptureMode_value'
  | 'quickCaptureMode_item'
  | 'lifeQuickMetric'
  | 'lifeQuickValue'
  | 'lifeQuickValueFor'
  | 'lifeQuickValueRequired'
  | 'lifeQuickNoMetric'
  | 'lifeQuickLog'
  | 'lifeQuickItemTitle'
  | 'lifeQuickItemHint'
  | 'lifeQuickItemRequired'
  | 'lifeQuickItemSaved'
  | 'lifeQuickNoLog'
  | 'lifeQuickOpenArea';

export const lifeQuickCaptureTranslations: Record<Language, Record<LifeQuickCaptureTranslationKey, string>> = {
  en: {
    quickCaptureWhat: 'What to capture',
    quickCaptureMode_note: 'Note',
    quickCaptureMode_value: 'Value',
    quickCaptureMode_item: 'Log item',
    lifeQuickMetric: 'Metric',
    lifeQuickValue: 'Value',
    lifeQuickValueFor: 'For {period}',
    lifeQuickValueRequired: 'Type a value, or n/a when it does not apply.',
    lifeQuickNoMetric: 'No metric asks for a value now. Metrics asked for in the check-in show here.',
    lifeQuickLog: 'Log',
    lifeQuickItemTitle: 'Title',
    lifeQuickItemHint: 'Saved as done today; add its other fields on the area’s page.',
    lifeQuickItemRequired: 'Give the item a title.',
    lifeQuickItemSaved: '“{title}” is saved in {log}.',
    lifeQuickNoLog: 'No log yet. Add one on an area’s page under Logs.',
    lifeQuickOpenArea: 'Open the area',
  },
  fr: {
    quickCaptureWhat: 'Que noter',
    quickCaptureMode_note: 'Note',
    quickCaptureMode_value: 'Valeur',
    quickCaptureMode_item: 'Élément de carnet',
    lifeQuickMetric: 'Indicateur',
    lifeQuickValue: 'Valeur',
    lifeQuickValueFor: 'Pour {period}',
    lifeQuickValueRequired: 'Saisissez une valeur, ou s.o. quand elle ne s’applique pas.',
    lifeQuickNoMetric: 'Aucun indicateur n’attend de valeur maintenant. Les indicateurs demandés dans le point apparaissent ici.',
    lifeQuickLog: 'Carnet',
    lifeQuickItemTitle: 'Titre',
    lifeQuickItemHint: 'Enregistré comme fait aujourd’hui ; ajoutez ses autres champs sur la page du domaine.',
    lifeQuickItemRequired: 'Donnez un titre à l’élément.',
    lifeQuickItemSaved: '« {title} » est enregistré dans {log}.',
    lifeQuickNoLog: 'Aucun carnet pour l’instant. Ajoutez-en un sur la page d’un domaine, sous Carnets.',
    lifeQuickOpenArea: 'Ouvrir le domaine',
  },
  es: {
    quickCaptureWhat: 'Qué anotar',
    quickCaptureMode_note: 'Nota',
    quickCaptureMode_value: 'Valor',
    quickCaptureMode_item: 'Elemento de registro',
    lifeQuickMetric: 'Indicador',
    lifeQuickValue: 'Valor',
    lifeQuickValueFor: 'Para {period}',
    lifeQuickValueRequired: 'Escribe un valor, o n/a cuando no aplica.',
    lifeQuickNoMetric: 'Ningún indicador espera un valor ahora. Aquí aparecen los indicadores que pide el repaso.',
    lifeQuickLog: 'Registro',
    lifeQuickItemTitle: 'Título',
    lifeQuickItemHint: 'Se guarda como hecho hoy; añade sus demás campos en la página del ámbito.',
    lifeQuickItemRequired: 'Ponle un título al elemento.',
    lifeQuickItemSaved: '«{title}» está guardado en {log}.',
    lifeQuickNoLog: 'Todavía no hay registros. Añade uno en la página de un ámbito, en Registros.',
    lifeQuickOpenArea: 'Abrir el ámbito',
  },
};
