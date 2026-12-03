import type { Language } from './translations';

/**
 * Life tracking's scale presets, start and end dates, and metric succession (ADR 0029, slice 4): the Scales section,
 * the scale, dates and redefine fields of the forms, and how the grids show the periods outside a metric's dates and
 * the values of the metric it succeeds.
 */
export type LifeDefinitionsTranslationKey =
  | 'lifeScales'
  | 'lifeScalesHelp'
  | 'lifeScalesEmpty'
  | 'lifeScaleAddTitle'
  | 'lifeScaleAdd'
  | 'lifeScaleEditTitle'
  | 'lifeScaleName'
  | 'lifeScaleNamePlaceholder'
  | 'lifeScaleNameRequired'
  | 'lifeScaleRange'
  | 'lifeScaleUsedBy_one'
  | 'lifeScaleUsedBy_other'
  | 'lifeScaleAdded'
  | 'lifeScaleSaved'
  | 'lifeScaleDeleted'
  | 'lifeScaleDeleteTitle'
  | 'lifeScaleDeleteMessage'
  | 'lifeScaleLimit'
  | 'lifeMetricScale'
  | 'lifeMetricOwnScale'
  | 'lifeMetricScaleOption'
  | 'lifeMetricScaleFollows'
  | 'lifeDates'
  | 'lifeDatesAlways'
  | 'lifeDatesBetween'
  | 'lifeDatesEra'
  | 'lifeDatesFrom'
  | 'lifeDatesUntil'
  | 'lifeDatesEraPick'
  | 'lifeDatesNoEras'
  | 'lifeDatesInvalid'
  | 'lifeDatesEraRequired'
  | 'lifeDatesHelp'
  | 'lifeDatesOpenHelp'
  | 'lifeDatesFromOnly'
  | 'lifeDatesUntilOnly'
  | 'lifeDatesRange'
  | 'lifeDatesOfEra'
  | 'lifeCellOutside'
  | 'lifeCellOutsideRead'
  | 'lifeCellEarlierRead'
  | 'lifeRedefine'
  | 'lifeRedefineNamed'
  | 'lifeRedefineHelp'
  | 'lifeRedefineFrom'
  | 'lifeRedefineFromRequired'
  | 'lifeRedefined'
  | 'lifeSucceededBy'
  | 'lifeSucceeds'
  | 'lifeEarlierValues'
  | 'lifeCellEarlier';

export const lifeDefinitionsTranslations: Record<Language, Record<LifeDefinitionsTranslationKey, string>> = {
  en: {
    lifeScales: 'Scales',
    lifeScalesHelp: 'A scale gives ratings the same words, edited in one place: every rating that follows it changes with it.',
    lifeScalesEmpty: 'No scales yet. Add one to share its words between ratings.',
    lifeScaleAddTitle: 'Add a scale',
    lifeScaleAdd: 'Add scale',
    lifeScaleEditTitle: 'Edit {name}',
    lifeScaleName: 'Name',
    lifeScaleNamePlaceholder: 'Quality',
    lifeScaleNameRequired: 'Give the scale a name.',
    lifeScaleRange: '{min} to {max}',
    lifeScaleUsedBy_one: 'Followed by {count} metric',
    lifeScaleUsedBy_other: 'Followed by {count} metrics',
    lifeScaleAdded: 'Added the {name} scale.',
    lifeScaleSaved: 'Saved the {name} scale and the ratings that follow it.',
    lifeScaleDeleted: 'Deleted the {name} scale.',
    lifeScaleDeleteTitle: 'Delete the {name} scale?',
    lifeScaleDeleteMessage: 'The ratings that follow it keep its scale and words as their own.',
    lifeScaleLimit: 'You have {limit} scales, the most you can have.',
    lifeMetricScale: 'Scale',
    lifeMetricOwnScale: 'Its own scale',
    lifeMetricScaleOption: '{name} ({min} to {max})',
    lifeMetricScaleFollows: 'Its scale and words come from {name}, edited under Scales on the Life tracking page.',
    lifeDates: 'When it is tracked',
    lifeDatesAlways: 'All the time',
    lifeDatesBetween: 'Between dates',
    lifeDatesEra: 'During a life era',
    lifeDatesFrom: 'From',
    lifeDatesUntil: 'Until',
    lifeDatesEraPick: 'Life era',
    lifeDatesNoEras: 'You have no life eras yet. Add them in your profile, under Life eras.',
    lifeDatesInvalid: 'The end cannot come before the start.',
    lifeDatesEraRequired: 'Choose a life era.',
    lifeDatesHelp: 'Periods outside these dates are not counted as missing.',
    lifeDatesOpenHelp: 'Leave a date empty for no start or no end.',
    lifeDatesFromOnly: 'Tracked from {start}',
    lifeDatesUntilOnly: 'Tracked until {end}',
    lifeDatesRange: 'Tracked from {start} to {end}',
    lifeDatesOfEra: '{dates}, during {era}',
    lifeCellOutside: 'not tracked then',
    lifeCellOutsideRead: '{cell}: not tracked then',
    lifeCellEarlierRead: '{cell}: {value}, recorded as {name} ({summary})',
    lifeRedefine: 'Redefine',
    lifeRedefineNamed: 'Redefine {name}',
    lifeRedefineHelp: 'For a new scale, type or frequency. {name} is archived with its values, which keep their own definition, and ends the day before the new definition starts.',
    lifeRedefineFrom: 'New definition from',
    lifeRedefineFromRequired: 'Choose the day the new definition starts.',
    lifeRedefined: 'Redefined {name}. The earlier values stay with the archived metric.',
    lifeSucceededBy: 'Redefined as {name} from {date}',
    lifeSucceeds: 'Continues {name} ({summary}), tracked until {date}',
    lifeEarlierValues: 'Greyed values: {name} ({summary}), before {date}',
    lifeCellEarlier: 'recorded as {name} ({summary})',
  },
  fr: {
    lifeScales: 'Échelles',
    lifeScalesHelp: 'Une échelle donne les mêmes mots à plusieurs notes, modifiés en un seul endroit : chaque note qui la suit change avec elle.',
    lifeScalesEmpty: 'Aucune échelle pour l’instant. Ajoutez-en une pour partager ses mots entre plusieurs notes.',
    lifeScaleAddTitle: 'Ajouter une échelle',
    lifeScaleAdd: 'Ajouter l’échelle',
    lifeScaleEditTitle: 'Modifier {name}',
    lifeScaleName: 'Nom',
    lifeScaleNamePlaceholder: 'Qualité',
    lifeScaleNameRequired: 'Donnez un nom à l’échelle.',
    lifeScaleRange: 'De {min} à {max}',
    lifeScaleUsedBy_one: 'Suivie par {count} indicateur',
    lifeScaleUsedBy_other: 'Suivie par {count} indicateurs',
    lifeScaleAdded: 'Échelle {name} ajoutée.',
    lifeScaleSaved: 'Échelle {name} enregistrée, avec les notes qui la suivent.',
    lifeScaleDeleted: 'Échelle {name} supprimée.',
    lifeScaleDeleteTitle: 'Supprimer l’échelle {name} ?',
    lifeScaleDeleteMessage: 'Les notes qui la suivent gardent son échelle et ses mots comme les leurs.',
    lifeScaleLimit: 'Vous avez {limit} échelles, le maximum possible.',
    lifeMetricScale: 'Échelle',
    lifeMetricOwnScale: 'Sa propre échelle',
    lifeMetricScaleOption: '{name} (de {min} à {max})',
    lifeMetricScaleFollows: 'Son échelle et ses mots viennent de {name}, modifiable dans Échelles sur la page Suivi de vie.',
    lifeDates: 'Quand il est suivi',
    lifeDatesAlways: 'Tout le temps',
    lifeDatesBetween: 'Entre deux dates',
    lifeDatesEra: 'Pendant une période de vie',
    lifeDatesFrom: 'Du',
    lifeDatesUntil: 'Au',
    lifeDatesEraPick: 'Période de vie',
    lifeDatesNoEras: 'Vous n’avez pas encore de périodes de vie. Ajoutez-les dans votre profil, sous Périodes de vie.',
    lifeDatesInvalid: 'La fin ne peut pas précéder le début.',
    lifeDatesEraRequired: 'Choisissez une période de vie.',
    lifeDatesHelp: 'Les périodes hors de ces dates ne comptent pas comme manquantes.',
    lifeDatesOpenHelp: 'Laissez une date vide pour ne pas fixer de début ou de fin.',
    lifeDatesFromOnly: 'Suivi depuis le {start}',
    lifeDatesUntilOnly: 'Suivi jusqu’au {end}',
    lifeDatesRange: 'Suivi du {start} au {end}',
    lifeDatesOfEra: '{dates}, pendant {era}',
    lifeCellOutside: 'pas suivi à ce moment',
    lifeCellOutsideRead: '{cell} : pas suivi à ce moment',
    lifeCellEarlierRead: '{cell} : {value}, saisi comme {name} ({summary})',
    lifeRedefine: 'Redéfinir',
    lifeRedefineNamed: 'Redéfinir {name}',
    lifeRedefineHelp: 'Pour une nouvelle échelle, un nouveau type ou une nouvelle fréquence. {name} est archivé avec ses valeurs, qui gardent leur définition, et s’arrête la veille du début de la nouvelle définition.',
    lifeRedefineFrom: 'Nouvelle définition à partir du',
    lifeRedefineFromRequired: 'Choisissez le jour où commence la nouvelle définition.',
    lifeRedefined: '{name} redéfini. Les valeurs précédentes restent avec l’indicateur archivé.',
    lifeSucceededBy: 'Redéfini en {name} à partir du {date}',
    lifeSucceeds: 'Prend la suite de {name} ({summary}), suivi jusqu’au {date}',
    lifeEarlierValues: 'Valeurs grisées : {name} ({summary}), avant le {date}',
    lifeCellEarlier: 'saisi comme {name} ({summary})',
  },
  es: {
    lifeScales: 'Escalas',
    lifeScalesHelp: 'Una escala da las mismas palabras a varias puntuaciones, editadas en un solo lugar: cada puntuación que la sigue cambia con ella.',
    lifeScalesEmpty: 'Aún no hay escalas. Añade una para compartir sus palabras entre puntuaciones.',
    lifeScaleAddTitle: 'Añadir una escala',
    lifeScaleAdd: 'Añadir escala',
    lifeScaleEditTitle: 'Editar {name}',
    lifeScaleName: 'Nombre',
    lifeScaleNamePlaceholder: 'Calidad',
    lifeScaleNameRequired: 'Ponle un nombre a la escala.',
    lifeScaleRange: 'De {min} a {max}',
    lifeScaleUsedBy_one: 'La sigue {count} indicador',
    lifeScaleUsedBy_other: 'La siguen {count} indicadores',
    lifeScaleAdded: 'Escala {name} añadida.',
    lifeScaleSaved: 'Escala {name} guardada, con las puntuaciones que la siguen.',
    lifeScaleDeleted: 'Escala {name} eliminada.',
    lifeScaleDeleteTitle: '¿Eliminar la escala {name}?',
    lifeScaleDeleteMessage: 'Las puntuaciones que la siguen conservan su escala y sus palabras como propias.',
    lifeScaleLimit: 'Tienes {limit} escalas, el máximo posible.',
    lifeMetricScale: 'Escala',
    lifeMetricOwnScale: 'Su propia escala',
    lifeMetricScaleOption: '{name} (de {min} a {max})',
    lifeMetricScaleFollows: 'Su escala y sus palabras vienen de {name}, editable en Escalas en la página de Seguimiento vital.',
    lifeDates: 'Cuándo se sigue',
    lifeDatesAlways: 'Siempre',
    lifeDatesBetween: 'Entre dos fechas',
    lifeDatesEra: 'Durante una etapa de la vida',
    lifeDatesFrom: 'Desde',
    lifeDatesUntil: 'Hasta',
    lifeDatesEraPick: 'Etapa de la vida',
    lifeDatesNoEras: 'Aún no tienes etapas de la vida. Añádelas en tu perfil, en Etapas de la vida.',
    lifeDatesInvalid: 'El final no puede ir antes del inicio.',
    lifeDatesEraRequired: 'Elige una etapa de la vida.',
    lifeDatesHelp: 'Los periodos fuera de estas fechas no cuentan como faltantes.',
    lifeDatesOpenHelp: 'Deja una fecha vacía para no fijar inicio o final.',
    lifeDatesFromOnly: 'Se sigue desde el {start}',
    lifeDatesUntilOnly: 'Se sigue hasta el {end}',
    lifeDatesRange: 'Se sigue del {start} al {end}',
    lifeDatesOfEra: '{dates}, durante {era}',
    lifeCellOutside: 'no se seguía entonces',
    lifeCellOutsideRead: '{cell}: no se seguía entonces',
    lifeCellEarlierRead: '{cell}: {value}, registrado como {name} ({summary})',
    lifeRedefine: 'Redefinir',
    lifeRedefineNamed: 'Redefinir {name}',
    lifeRedefineHelp: 'Para una nueva escala, tipo o frecuencia. {name} se archiva con sus valores, que conservan su definición, y termina el día antes de que empiece la nueva definición.',
    lifeRedefineFrom: 'Nueva definición desde el',
    lifeRedefineFromRequired: 'Elige el día en que empieza la nueva definición.',
    lifeRedefined: '{name} redefinido. Los valores anteriores se quedan con el indicador archivado.',
    lifeSucceededBy: 'Redefinido como {name} desde el {date}',
    lifeSucceeds: 'Continúa {name} ({summary}), seguido hasta el {date}',
    lifeEarlierValues: 'Valores en gris: {name} ({summary}), antes del {date}',
    lifeCellEarlier: 'registrado como {name} ({summary})',
  },
};
