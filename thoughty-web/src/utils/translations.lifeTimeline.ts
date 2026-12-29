import type { Language } from './translations';

/**
 * Life tracking slice 14 (ADR 0029 › Life timeline, events and state spans): the life timeline, entries marked as life
 * events, the year's achievements and misfortunes, eras with an area and a state, state spans and events on an area's
 * charts, and the formulas' `share`.
 */
export type LifeTimelineTranslationKey =
  | 'lifeTimelineTitle'
  | 'lifeTimelineIntro'
  | 'lifeTimelineOpen'
  | 'lifeTimelineToJournal'
  | 'lifeTimelineHowToMark'
  | 'lifeTimelineArea'
  | 'lifeTimelineAllAreas'
  | 'lifeTimelineMove'
  | 'lifeTimelineZoomOut'
  | 'lifeTimelineZoomIn'
  | 'lifeTimelineEarlier'
  | 'lifeTimelineLater'
  | 'lifeTimelineAsList'
  | 'lifeTimelineZoom_life'
  | 'lifeTimelineZoom_decade'
  | 'lifeTimelineZoom_year'
  | 'lifeTimelineZoom_month'
  | 'lifeTimelineDrawing'
  | 'lifeTimelineSummary'
  | 'lifeTimelineSummaryQuiet'
  | 'lifeTimelineLaneEras'
  | 'lifeTimelineLaneScore'
  | 'lifeTimelineLaneEvents'
  | 'lifeTimelineLaneItems'
  | 'lifeTimelineEventLabel'
  | 'lifeTimelineZoomInto'
  | 'lifeTimelineListTitle'
  | 'lifeTimelineNothingHere'
  | 'lifeTimelineWhen'
  | 'lifeTimelineWhat'
  | 'lifeTimelineKind'
  | 'lifeTimelineKindEra'
  | 'lifeTimelineKindState'
  | 'lifeTimelineKindEvent'
  | 'lifeTimelineKindItem'
  | 'lifeTimelineSince'
  | 'lifeTimelineFromTo'
  | 'lifeTimelineScoresTitle'
  | 'lifeYearEventsTitle'
  | 'lifeAchievementsOf'
  | 'lifeAchievementsNone'
  | 'lifeMisfortunesOf'
  | 'lifeMisfortunesNone'
  | 'lifeAreaEventsTitle'
  | 'lifeAreaEventsEmpty'
  | 'lifeEventMarkAction'
  | 'lifeEventEditAction'
  | 'lifeEventMarkTitle'
  | 'lifeEventEditTitle'
  | 'lifeEventDialogHelp'
  | 'lifeEventComposerTitle'
  | 'lifeEventComposerHint'
  | 'lifeEventComposerDrop'
  | 'lifeEventComposerFailed'
  | 'lifeEventArea'
  | 'lifeEventNoArea'
  | 'lifeEventImpact'
  | 'lifeEventImpact_minus2'
  | 'lifeEventImpact_minus1'
  | 'lifeEventImpact_0'
  | 'lifeEventImpact_1'
  | 'lifeEventImpact_2'
  | 'lifeEventMark'
  | 'lifeEventSave'
  | 'lifeEventUnmark'
  | 'lifeEventUntitled'
  | 'lifeEventOpenEntry'
  | 'lifeEventCardClose'
  | 'lifeEventBadge'
  | 'lifeEventBadgeRead'
  | 'lifeEraArea'
  | 'lifeEraNoArea'
  | 'lifeEraState'
  | 'lifeEraStatePlaceholder'
  | 'lifeEraStateHelp'
  | 'lifeEraStateInvalid'
  | 'lifeEraRating'
  | 'lifeEraNoRating'
  | 'lifeEraRatingOutOf'
  | 'lifeEraRatingHelp'
  | 'lifeChartStates'
  | 'lifeChartEvents'
  | 'lifeFormulaSyntax_share'
  | 'lifeFormulaFunction_share'
  | 'lifeFormulaStateOutsideShare'
  | 'lifeFormulaShareState'
  | 'lifeFormulaStateInvalid';

export const lifeTimelineTranslations: Record<Language, Record<LifeTimelineTranslationKey, string>> = {
  en: {
    lifeTimelineTitle: 'Life timeline',
    lifeTimelineIntro: 'Your life on one line: life eras, life events, log items and scores, from the whole of it down to a month.',
    lifeTimelineOpen: 'Life timeline',
    lifeTimelineToJournal: 'Open the journal',
    lifeTimelineHowToMark: 'A life event is an entry: in the journal, choose Mark as a life event in an entry’s More actions menu. Give a life era an area and a state in Profile › Life eras.',
    lifeTimelineArea: 'Area',
    lifeTimelineAllAreas: 'All areas',
    lifeTimelineMove: 'Zoom and move',
    lifeTimelineZoomOut: 'Zoom out',
    lifeTimelineZoomIn: 'Zoom in',
    lifeTimelineEarlier: 'Earlier',
    lifeTimelineLater: 'Later',
    lifeTimelineAsList: 'Show as list',
    lifeTimelineZoom_life: 'Your whole life: {period}',
    lifeTimelineZoom_decade: 'The decade {period}',
    lifeTimelineZoom_year: 'The year {period}',
    lifeTimelineZoom_month: '{period}',
    lifeTimelineDrawing: 'Life timeline',
    lifeTimelineSummary: 'Shown here — life eras: {eras}; life events: {events}; log items: {items}. Show as list reads them in order.',
    lifeTimelineSummaryQuiet: 'Life eras, life events and log items of this period. Show as list reads them in order.',
    lifeTimelineLaneEras: 'Eras',
    lifeTimelineLaneScore: 'Score',
    lifeTimelineLaneEvents: 'Events',
    lifeTimelineLaneItems: 'Log items',
    lifeTimelineEventLabel: '{day}: {title} ({impact}, {area})',
    lifeTimelineZoomInto: 'Zoom into {period}',
    lifeTimelineListTitle: 'Life eras, life events and log items, in order',
    lifeTimelineNothingHere: 'Nothing here yet for this period.',
    lifeTimelineWhen: 'When',
    lifeTimelineWhat: 'What',
    lifeTimelineKind: 'Kind',
    lifeTimelineKindEra: 'Life era',
    lifeTimelineKindState: 'Life era (state)',
    lifeTimelineKindEvent: 'Life event',
    lifeTimelineKindItem: 'Log item: {log}',
    lifeTimelineSince: 'since {start}',
    lifeTimelineFromTo: '{start} to {end}',
    lifeTimelineScoresTitle: 'Scores of this period',
    lifeYearEventsTitle: 'Achievements and misfortunes',
    lifeAchievementsOf: 'Achievements of {year}',
    lifeAchievementsNone: 'No life event that went well is marked in {year}.',
    lifeMisfortunesOf: 'Misfortunes of {year}',
    lifeMisfortunesNone: 'No hard life event is marked in {year}.',
    lifeAreaEventsTitle: 'Life events',
    lifeAreaEventsEmpty: 'No life event in this area yet. In the journal, choose Mark as a life event in an entry’s More actions menu.',
    lifeEventMarkAction: 'Mark as a life event',
    lifeEventEditAction: 'Change the life event',
    lifeEventMarkTitle: 'Mark as a life event',
    lifeEventEditTitle: 'Change the life event',
    lifeEventDialogHelp: 'The entry stays as it is and shows on your life timeline: good ones are the year’s achievements, hard ones its misfortunes.',
    lifeEventComposerTitle: 'Life event',
    lifeEventComposerHint: 'Saving marks this entry as a life event on your life timeline: good ones are the year’s achievements, hard ones its misfortunes.',
    lifeEventComposerDrop: 'Don’t mark it',
    lifeEventComposerFailed: 'Your entry is saved, but it couldn’t be marked as a life event: {reason} Mark it from its More actions menu.',
    lifeEventArea: 'Area',
    lifeEventNoArea: 'No area',
    lifeEventImpact: 'How it weighed',
    lifeEventImpact_minus2: 'Very hard',
    lifeEventImpact_minus1: 'Hard',
    lifeEventImpact_0: 'Neutral',
    lifeEventImpact_1: 'Good',
    lifeEventImpact_2: 'Very good',
    lifeEventMark: 'Mark it',
    lifeEventSave: 'Save',
    lifeEventUnmark: 'Take the mark off',
    lifeEventUntitled: 'Untitled entry',
    lifeEventOpenEntry: 'Open the entry',
    lifeEventCardClose: 'Close this life event',
    lifeEventBadge: 'Life event',
    lifeEventBadgeRead: 'Life event, {impact}: open the life timeline',
    lifeEraArea: 'Area in Life tracking',
    lifeEraNoArea: 'No area',
    lifeEraState: 'State',
    lifeEraStatePlaceholder: 'In a relationship',
    lifeEraStateHelp: 'A state such as In a relationship or Employed: the area’s charts show it as a band, and formulas measure the share of a period in it with share("…").',
    lifeEraStateInvalid: 'A state has no quotes, brackets or braces.',
    lifeEraRating: 'Quality rating',
    lifeEraNoRating: 'No rating',
    lifeEraRatingOutOf: '{rating}/5',
    lifeEraRatingHelp: 'Optional 1–5 rating for how this era, relationship or living arrangement felt.',
    lifeChartStates: 'States: {list}.',
    lifeChartEvents: 'Life events: {list}.',
    lifeFormulaSyntax_share: 'share("state")',
    lifeFormulaFunction_share: 'The share of the period (0 to 1) spent in a state of your life eras, such as "In a relationship"; the current period as far as it has gone.',
    lifeFormulaStateOutsideShare: 'A state in quotes is read only by share("…").',
    lifeFormulaShareState: 'share reads a state in double quotes, such as share("Employed").',
    lifeFormulaStateInvalid: 'A state has 1 to 50 characters, without quotes, brackets or braces.',
  },
  fr: {
    lifeTimelineTitle: 'Frise de vie',
    lifeTimelineIntro: 'Votre vie sur une ligne : périodes de vie, événements de vie, éléments de carnet et scores, de toute la vie jusqu’à un mois.',
    lifeTimelineOpen: 'Frise de vie',
    lifeTimelineToJournal: 'Ouvrir le Journal',
    lifeTimelineHowToMark: 'Un événement de vie est une entrée : dans le Journal, choisissez Marquer comme événement de vie dans le menu Plus d\'actions d’une entrée. Donnez un domaine et un état à une période de vie dans Profil › Périodes de vie.',
    lifeTimelineArea: 'Domaine',
    lifeTimelineAllAreas: 'Tous les domaines',
    lifeTimelineMove: 'Zoomer et se déplacer',
    lifeTimelineZoomOut: 'Dézoomer',
    lifeTimelineZoomIn: 'Zoomer',
    lifeTimelineEarlier: 'Avant',
    lifeTimelineLater: 'Après',
    lifeTimelineAsList: 'Afficher en liste',
    lifeTimelineZoom_life: 'Toute votre vie : {period}',
    lifeTimelineZoom_decade: 'La décennie {period}',
    lifeTimelineZoom_year: 'L’année {period}',
    lifeTimelineZoom_month: '{period}',
    lifeTimelineDrawing: 'Frise de vie',
    lifeTimelineSummary: 'Affichés ici — périodes de vie : {eras} ; événements de vie : {events} ; éléments de carnet : {items}. Afficher en liste les lit dans l’ordre.',
    lifeTimelineSummaryQuiet: 'Périodes de vie, événements de vie et éléments de carnet de cette période. Afficher en liste les lit dans l’ordre.',
    lifeTimelineLaneEras: 'Périodes',
    lifeTimelineLaneScore: 'Score',
    lifeTimelineLaneEvents: 'Événements',
    lifeTimelineLaneItems: 'Éléments',
    lifeTimelineEventLabel: '{day} : {title} ({impact}, {area})',
    lifeTimelineZoomInto: 'Zoomer sur {period}',
    lifeTimelineListTitle: 'Périodes de vie, événements de vie et éléments de carnet, dans l’ordre',
    lifeTimelineNothingHere: 'Rien encore sur cette période.',
    lifeTimelineWhen: 'Quand',
    lifeTimelineWhat: 'Quoi',
    lifeTimelineKind: 'Type',
    lifeTimelineKindEra: 'Période de vie',
    lifeTimelineKindState: 'Période de vie (état)',
    lifeTimelineKindEvent: 'Événement de vie',
    lifeTimelineKindItem: 'Élément du carnet : {log}',
    lifeTimelineSince: 'depuis le {start}',
    lifeTimelineFromTo: 'du {start} au {end}',
    lifeTimelineScoresTitle: 'Scores de cette période',
    lifeYearEventsTitle: 'Réussites et coups durs',
    lifeAchievementsOf: 'Réussites de {year}',
    lifeAchievementsNone: 'Aucun événement de vie heureux n’est marqué en {year}.',
    lifeMisfortunesOf: 'Coups durs de {year}',
    lifeMisfortunesNone: 'Aucun événement de vie difficile n’est marqué en {year}.',
    lifeAreaEventsTitle: 'Événements de vie',
    lifeAreaEventsEmpty: 'Aucun événement de vie dans ce domaine pour l’instant. Dans le Journal, choisissez Marquer comme événement de vie dans le menu Plus d\'actions d’une entrée.',
    lifeEventMarkAction: 'Marquer comme événement de vie',
    lifeEventEditAction: 'Modifier l’événement de vie',
    lifeEventMarkTitle: 'Marquer comme événement de vie',
    lifeEventEditTitle: 'Modifier l’événement de vie',
    lifeEventDialogHelp: 'L’entrée reste telle quelle et apparaît sur votre frise de vie : les heureux sont les réussites de l’année, les difficiles ses coups durs.',
    lifeEventComposerTitle: 'Événement de vie',
    lifeEventComposerHint: 'L’enregistrer marque cette entrée comme événement de vie sur votre frise de vie : les heureux sont les réussites de l’année, les difficiles ses coups durs.',
    lifeEventComposerDrop: 'Ne pas la marquer',
    lifeEventComposerFailed: 'Votre entrée est enregistrée, mais elle n’a pas pu être marquée comme événement de vie : {reason} Marquez-la depuis son menu Plus d\'actions.',
    lifeEventArea: 'Domaine',
    lifeEventNoArea: 'Aucun domaine',
    lifeEventImpact: 'Ce qu’il a pesé',
    lifeEventImpact_minus2: 'Très dur',
    lifeEventImpact_minus1: 'Dur',
    lifeEventImpact_0: 'Neutre',
    lifeEventImpact_1: 'Heureux',
    lifeEventImpact_2: 'Très heureux',
    lifeEventMark: 'Marquer',
    lifeEventSave: 'Enregistrer',
    lifeEventUnmark: 'Retirer la marque',
    lifeEventUntitled: 'Entrée sans titre',
    lifeEventOpenEntry: 'Ouvrir l’entrée',
    lifeEventCardClose: 'Fermer cet événement de vie',
    lifeEventBadge: 'Événement de vie',
    lifeEventBadgeRead: 'Événement de vie, {impact} : ouvrir la frise de vie',
    lifeEraArea: 'Domaine du Suivi de vie',
    lifeEraNoArea: 'Aucun domaine',
    lifeEraState: 'État',
    lifeEraStatePlaceholder: 'En couple',
    lifeEraStateHelp: 'Un état comme En couple ou En poste : les graphiques du domaine l’affichent en bande, et les formules mesurent la part d’une période passée dans cet état avec share("…").',
    lifeEraStateInvalid: 'Un état ne contient ni guillemets, ni crochets, ni accolades.',
    lifeEraRating: 'Note de qualité',
    lifeEraNoRating: 'Aucune note',
    lifeEraRatingOutOf: '{rating}/5',
    lifeEraRatingHelp: 'Note facultative de 1 à 5 pour qualifier cette période, cette relation ou ce lieu de vie.',
    lifeChartStates: 'États : {list}.',
    lifeChartEvents: 'Événements de vie : {list}.',
    lifeFormulaSyntax_share: 'share("état")',
    lifeFormulaFunction_share: 'La part de la période (de 0 à 1) passée dans un état de vos périodes de vie, comme « En couple » ; la période en cours, jusqu’à aujourd’hui.',
    lifeFormulaStateOutsideShare: 'Un état entre guillemets ne se lit que dans share("…").',
    lifeFormulaShareState: 'share lit un état entre guillemets droits, comme share("En poste").',
    lifeFormulaStateInvalid: 'Un état compte de 1 à 50 caractères, sans guillemets, crochets ni accolades.',
  },
  es: {
    lifeTimelineTitle: 'Línea de vida',
    lifeTimelineIntro: 'Tu vida en una línea: etapas de la vida, acontecimientos vitales, elementos de registro y puntuaciones, de la vida entera hasta un mes.',
    lifeTimelineOpen: 'Línea de vida',
    lifeTimelineToJournal: 'Abrir el Diario',
    lifeTimelineHowToMark: 'Un acontecimiento vital es una entrada: en el Diario, elige Marcar como acontecimiento vital en el menú Más acciones de una entrada. Da un ámbito y un estado a una etapa de la vida en Perfil › Etapas de la vida.',
    lifeTimelineArea: 'Ámbito',
    lifeTimelineAllAreas: 'Todos los ámbitos',
    lifeTimelineMove: 'Acercar y desplazarse',
    lifeTimelineZoomOut: 'Alejar',
    lifeTimelineZoomIn: 'Acercar',
    lifeTimelineEarlier: 'Antes',
    lifeTimelineLater: 'Después',
    lifeTimelineAsList: 'Ver como lista',
    lifeTimelineZoom_life: 'Toda tu vida: {period}',
    lifeTimelineZoom_decade: 'La década {period}',
    lifeTimelineZoom_year: 'El año {period}',
    lifeTimelineZoom_month: '{period}',
    lifeTimelineDrawing: 'Línea de vida',
    lifeTimelineSummary: 'Aquí se muestran — etapas de la vida: {eras}; acontecimientos vitales: {events}; elementos de registro: {items}. Ver como lista los lee en orden.',
    lifeTimelineSummaryQuiet: 'Etapas de la vida, acontecimientos vitales y elementos de registro de este periodo. Ver como lista los lee en orden.',
    lifeTimelineLaneEras: 'Etapas',
    lifeTimelineLaneScore: 'Puntuación',
    lifeTimelineLaneEvents: 'Acontecimientos',
    lifeTimelineLaneItems: 'Elementos',
    lifeTimelineEventLabel: '{day}: {title} ({impact}, {area})',
    lifeTimelineZoomInto: 'Acercar a {period}',
    lifeTimelineListTitle: 'Etapas de la vida, acontecimientos vitales y elementos de registro, en orden',
    lifeTimelineNothingHere: 'Todavía no hay nada en este periodo.',
    lifeTimelineWhen: 'Cuándo',
    lifeTimelineWhat: 'Qué',
    lifeTimelineKind: 'Tipo',
    lifeTimelineKindEra: 'Etapa de la vida',
    lifeTimelineKindState: 'Etapa de la vida (estado)',
    lifeTimelineKindEvent: 'Acontecimiento vital',
    lifeTimelineKindItem: 'Elemento del registro: {log}',
    lifeTimelineSince: 'desde el {start}',
    lifeTimelineFromTo: 'del {start} al {end}',
    lifeTimelineScoresTitle: 'Puntuaciones de este periodo',
    lifeYearEventsTitle: 'Logros y reveses',
    lifeAchievementsOf: 'Logros de {year}',
    lifeAchievementsNone: 'No hay ningún acontecimiento vital feliz marcado en {year}.',
    lifeMisfortunesOf: 'Reveses de {year}',
    lifeMisfortunesNone: 'No hay ningún acontecimiento vital difícil marcado en {year}.',
    lifeAreaEventsTitle: 'Acontecimientos vitales',
    lifeAreaEventsEmpty: 'Todavía no hay acontecimientos vitales en este ámbito. En el Diario, elige Marcar como acontecimiento vital en el menú Más acciones de una entrada.',
    lifeEventMarkAction: 'Marcar como acontecimiento vital',
    lifeEventEditAction: 'Cambiar el acontecimiento vital',
    lifeEventMarkTitle: 'Marcar como acontecimiento vital',
    lifeEventEditTitle: 'Cambiar el acontecimiento vital',
    lifeEventDialogHelp: 'La entrada queda como está y aparece en tu línea de vida: los felices son los logros del año, los difíciles sus reveses.',
    lifeEventComposerTitle: 'Acontecimiento vital',
    lifeEventComposerHint: 'Al guardarla, esta entrada queda marcada como acontecimiento vital en tu línea de vida: los felices son los logros del año, los difíciles sus reveses.',
    lifeEventComposerDrop: 'No marcarla',
    lifeEventComposerFailed: 'Tu entrada está guardada, pero no se pudo marcar como acontecimiento vital: {reason} Márcala desde su menú Más acciones.',
    lifeEventArea: 'Ámbito',
    lifeEventNoArea: 'Sin ámbito',
    lifeEventImpact: 'Cómo pesó',
    lifeEventImpact_minus2: 'Muy duro',
    lifeEventImpact_minus1: 'Duro',
    lifeEventImpact_0: 'Neutro',
    lifeEventImpact_1: 'Feliz',
    lifeEventImpact_2: 'Muy feliz',
    lifeEventMark: 'Marcar',
    lifeEventSave: 'Guardar',
    lifeEventUnmark: 'Quitar la marca',
    lifeEventUntitled: 'Entrada sin título',
    lifeEventOpenEntry: 'Abrir la entrada',
    lifeEventCardClose: 'Cerrar este acontecimiento vital',
    lifeEventBadge: 'Acontecimiento vital',
    lifeEventBadgeRead: 'Acontecimiento vital, {impact}: abrir la línea de vida',
    lifeEraArea: 'Ámbito del Seguimiento vital',
    lifeEraNoArea: 'Sin ámbito',
    lifeEraState: 'Estado',
    lifeEraStatePlaceholder: 'En pareja',
    lifeEraStateHelp: 'Un estado como En pareja o Con empleo: los gráficos del ámbito lo muestran como una franja, y las fórmulas miden la parte de un periodo pasada en él con share("…").',
    lifeEraStateInvalid: 'Un estado no lleva comillas, corchetes ni llaves.',
    lifeEraRating: 'Valoración de calidad',
    lifeEraNoRating: 'Sin valoración',
    lifeEraRatingOutOf: '{rating}/5',
    lifeEraRatingHelp: 'Valoración opcional de 1 a 5 para cómo viviste esta etapa, relación o convivencia.',
    lifeChartStates: 'Estados: {list}.',
    lifeChartEvents: 'Acontecimientos vitales: {list}.',
    lifeFormulaSyntax_share: 'share("estado")',
    lifeFormulaFunction_share: 'La parte del periodo (de 0 a 1) pasada en un estado de tus etapas de la vida, como «En pareja»; el periodo en curso, hasta hoy.',
    lifeFormulaStateOutsideShare: 'Un estado entre comillas solo se lee dentro de share("…").',
    lifeFormulaShareState: 'share lee un estado entre comillas dobles, como share("Con empleo").',
    lifeFormulaStateInvalid: 'Un estado tiene de 1 a 50 caracteres, sin comillas, corchetes ni llaves.',
  },
};
