import type { Language } from './translations';

/**
 * Life tracking slice 14b (ADR 0029 › The year's outlook and intentions): the hopes, out of 10, and the intentions
 * written for a year, per area and for the life as a whole, beside how the year went.
 */
export type LifeOutlookTranslationKey =
  | 'lifeOutlookTitle'
  | 'lifeOutlookIntro'
  | 'lifeOutlookOpen'
  | 'lifeOutlookMove'
  | 'lifeOutlookEarlier'
  | 'lifeOutlookLater'
  | 'lifeOutlookThisYear'
  | 'lifeOutlookYear'
  | 'lifeOutlookFormTitle'
  | 'lifeOutlookFormHint'
  | 'lifeOutlookLife'
  | 'lifeOutlookArchived'
  | 'lifeOutlookHope'
  | 'lifeOutlookNoHope'
  | 'lifeOutlookIntention'
  | 'lifeOutlookSave'
  | 'lifeOutlookSaved'
  | 'lifeOutlookUnchanged'
  | 'lifeOutlookReviewTitle'
  | 'lifeOutlookReviewSoFar'
  | 'lifeOutlookReviewHint'
  | 'lifeOutlookReviewNone'
  | 'lifeOutlookArea'
  | 'lifeOutlookScore'
  | 'lifeOutlookCompared'
  | 'lifeOutlookNoScore'
  | 'lifeOutlookMet'
  | 'lifeOutlookAbove'
  | 'lifeOutlookBelow'
  | 'lifeOutlookEventsTitle';

export const lifeOutlookTranslations: Record<Language, Record<LifeOutlookTranslationKey, string>> = {
  en: {
    lifeOutlookTitle: 'Year outlook',
    lifeOutlookIntro: 'At the start of a year, say how you hope it will go and what you mean to do; along the way and at its end, see how it went.',
    lifeOutlookOpen: 'Year outlook',
    lifeOutlookMove: 'Choose the year',
    lifeOutlookEarlier: 'Earlier year',
    lifeOutlookLater: 'Later year',
    lifeOutlookThisYear: 'This year',
    lifeOutlookYear: 'Outlook for {year}',
    lifeOutlookFormTitle: 'Your hopes and intentions for {year}',
    lifeOutlookFormHint: 'Give your life as a whole and each area the score you hope it gets this year, out of 10, and write what you mean to do. Leave both empty to take an outlook away.',
    lifeOutlookLife: 'Life as a whole',
    lifeOutlookArchived: '{name} (archived)',
    lifeOutlookHope: 'Hoped score',
    lifeOutlookNoHope: 'No hope set',
    lifeOutlookIntention: 'Intentions',
    lifeOutlookSave: 'Save the outlook',
    lifeOutlookSaved: 'The outlook for {year} is saved.',
    lifeOutlookUnchanged: 'Nothing changed.',
    lifeOutlookReviewTitle: 'How {year} went',
    lifeOutlookReviewSoFar: 'How {year} is going so far',
    lifeOutlookReviewHint: 'Each score is the year’s area score, worked out from the metrics with a score. A score within half a point of the hope meets it.',
    lifeOutlookReviewNone: 'There are no hopes or intentions for {year}.',
    lifeOutlookArea: 'Area',
    lifeOutlookScore: 'Score',
    lifeOutlookCompared: 'Compared with the hope',
    lifeOutlookNoScore: 'No score',
    lifeOutlookMet: 'Hope met',
    lifeOutlookAbove: '{difference} above the hope',
    lifeOutlookBelow: '{difference} below the hope',
    lifeOutlookEventsTitle: 'What happened in {year}',
  },
  fr: {
    lifeOutlookTitle: 'Perspectives de l’année',
    lifeOutlookIntro: 'En début d’année, dites comment vous espérez qu’elle se passe et ce que vous comptez faire ; en cours de route et à la fin, voyez comment elle s’est passée.',
    lifeOutlookOpen: 'Perspectives de l’année',
    lifeOutlookMove: 'Choisir l’année',
    lifeOutlookEarlier: 'Année précédente',
    lifeOutlookLater: 'Année suivante',
    lifeOutlookThisYear: 'Cette année',
    lifeOutlookYear: 'Perspectives pour {year}',
    lifeOutlookFormTitle: 'Vos espoirs et vos intentions pour {year}',
    lifeOutlookFormHint: 'Donnez à votre vie dans son ensemble et à chaque domaine le score que vous espérez cette année, sur 10, et écrivez ce que vous comptez faire. Laissez les deux vides pour retirer des perspectives.',
    lifeOutlookLife: 'La vie dans son ensemble',
    lifeOutlookArchived: '{name} (archivé)',
    lifeOutlookHope: 'Score espéré',
    lifeOutlookNoHope: 'Aucun espoir indiqué',
    lifeOutlookIntention: 'Intentions',
    lifeOutlookSave: 'Enregistrer les perspectives',
    lifeOutlookSaved: 'Les perspectives pour {year} sont enregistrées.',
    lifeOutlookUnchanged: 'Rien n’a changé.',
    lifeOutlookReviewTitle: 'Comment {year} s’est passée',
    lifeOutlookReviewSoFar: 'Comment {year} se passe jusqu’ici',
    lifeOutlookReviewHint: 'Chaque score est le score du domaine pour l’année, calculé à partir des métriques qui ont un score. Un score à moins d’un demi-point de l’espoir l’atteint.',
    lifeOutlookReviewNone: 'Aucun espoir ni aucune intention pour {year}.',
    lifeOutlookArea: 'Domaine',
    lifeOutlookScore: 'Score',
    lifeOutlookCompared: 'Par rapport à l’espoir',
    lifeOutlookNoScore: 'Aucun score',
    lifeOutlookMet: 'Espoir atteint',
    lifeOutlookAbove: '{difference} au-dessus de l’espoir',
    lifeOutlookBelow: '{difference} en dessous de l’espoir',
    lifeOutlookEventsTitle: 'Ce qui s’est passé en {year}',
  },
  es: {
    lifeOutlookTitle: 'Perspectivas del año',
    lifeOutlookIntro: 'Al empezar un año, di cómo esperas que vaya y qué piensas hacer; a lo largo del año y al terminar, mira cómo fue.',
    lifeOutlookOpen: 'Perspectivas del año',
    lifeOutlookMove: 'Elegir el año',
    lifeOutlookEarlier: 'Año anterior',
    lifeOutlookLater: 'Año siguiente',
    lifeOutlookThisYear: 'Este año',
    lifeOutlookYear: 'Perspectivas para {year}',
    lifeOutlookFormTitle: 'Tus esperanzas e intenciones para {year}',
    lifeOutlookFormHint: 'Da a tu vida en conjunto y a cada ámbito la puntuación que esperas este año, de 10, y escribe qué piensas hacer. Deja ambos vacíos para quitar unas perspectivas.',
    lifeOutlookLife: 'La vida en conjunto',
    lifeOutlookArchived: '{name} (archivado)',
    lifeOutlookHope: 'Puntuación esperada',
    lifeOutlookNoHope: 'Sin esperanza indicada',
    lifeOutlookIntention: 'Intenciones',
    lifeOutlookSave: 'Guardar las perspectivas',
    lifeOutlookSaved: 'Las perspectivas para {year} están guardadas.',
    lifeOutlookUnchanged: 'No ha cambiado nada.',
    lifeOutlookReviewTitle: 'Cómo fue {year}',
    lifeOutlookReviewSoFar: 'Cómo va {year} hasta ahora',
    lifeOutlookReviewHint: 'Cada puntuación es la del ámbito en el año, calculada a partir de las métricas con puntuación. Una puntuación a menos de medio punto de la esperanza la alcanza.',
    lifeOutlookReviewNone: 'No hay esperanzas ni intenciones para {year}.',
    lifeOutlookArea: 'Ámbito',
    lifeOutlookScore: 'Puntuación',
    lifeOutlookCompared: 'Frente a la esperanza',
    lifeOutlookNoScore: 'Sin puntuación',
    lifeOutlookMet: 'Esperanza alcanzada',
    lifeOutlookAbove: '{difference} por encima de la esperanza',
    lifeOutlookBelow: '{difference} por debajo de la esperanza',
    lifeOutlookEventsTitle: 'Lo que pasó en {year}',
  },
};
