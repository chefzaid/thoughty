import type { Language } from './translations';

/** Life tracking slice 13: the dashboards and their widgets. */
export type LifeDashboardTranslationKey =
  | 'lifeDashboardsTitle'
  | 'lifeDashboardsIntro'
  | 'lifeDashboardsOpen'
  | 'lifeDashboardsTabs'
  | 'lifeDashboardsArrange'
  | 'lifeDashboardsDone'
  | 'lifeDashboardsOrder'
  | 'lifeDashboardsReordered'
  | 'lifeDashboardsEmptyTitle'
  | 'lifeDashboardsEmpty'
  | 'lifeDashboardAdd'
  | 'lifeDashboardAddTitle'
  | 'lifeDashboardAdded'
  | 'lifeDashboardName'
  | 'lifeDashboardNamePlaceholder'
  | 'lifeDashboardNameRequired'
  | 'lifeDashboardRename'
  | 'lifeDashboardRenameTitle'
  | 'lifeDashboardRenamed'
  | 'lifeDashboardDelete'
  | 'lifeDashboardDeleteTitle'
  | 'lifeDashboardDeleteMessage'
  | 'lifeDashboardDeleted'
  | 'lifeDashboardStart'
  | 'lifeDashboardStartEmpty'
  | 'lifeDashboardStarterName'
  | 'lifeDashboardNoWidgets'
  | 'lifeWidgetAdd'
  | 'lifeWidgetAddTitle'
  | 'lifeWidgetEditTitle'
  | 'lifeWidgetKind'
  | 'lifeWidgetKind_metric'
  | 'lifeWidgetKind_latest'
  | 'lifeWidgetKind_scores'
  | 'lifeWidgetKind_wheel'
  | 'lifeWidgetKind_log'
  | 'lifeWidgetKind_goals'
  | 'lifeWidgetKind_habits'
  | 'lifeWidgetKind_activity'
  | 'lifeWidgetKind_moods'
  | 'lifeWidgetKind_events'
  | 'lifeWidgetKindHelp_metric'
  | 'lifeWidgetKindHelp_latest'
  | 'lifeWidgetKindHelp_scores'
  | 'lifeWidgetKindHelp_wheel'
  | 'lifeWidgetKindHelp_log'
  | 'lifeWidgetKindHelp_goals'
  | 'lifeWidgetKindHelp_habits'
  | 'lifeWidgetKindHelp_activity'
  | 'lifeWidgetKindHelp_moods'
  | 'lifeWidgetKindHelp_events'
  | 'lifeWidgetMetric'
  | 'lifeWidgetLog'
  | 'lifeWidgetChoose'
  | 'lifeWidgetChart'
  | 'lifeWidgetChart_line'
  | 'lifeWidgetChart_bar'
  | 'lifeWidgetChart_stacked'
  | 'lifeWidgetChart_pie'
  | 'lifeWidgetChart_heatmap'
  | 'lifeWidgetChart_calendar'
  | 'lifeCalendarSummary'
  | 'lifeCalendarDay'
  | 'lifePieShare'
  | 'lifePieScore'
  | 'lifePiePeriods'
  | 'lifeWidgetMetricRequired'
  | 'lifeWidgetLogRequired'
  | 'lifeWidgetAdded'
  | 'lifeWidgetSaved'
  | 'lifeWidgetRemoved'
  | 'lifeWidgetMoved'
  | 'lifeWidgetRemove'
  | 'lifeWidgetRemoveTitle'
  | 'lifeWidgetRemoveMessage'
  | 'lifeWidgetEditNamed'
  | 'lifeWidgetRemoveNamed'
  | 'lifeWidgetLimit'
  | 'lifeWidgetGone'
  | 'lifeWidgetSensitiveHidden'
  | 'lifeWidget_wheel'
  | 'lifeWidget_goals'
  | 'lifeWidget_habits'
  | 'lifeWidget_activity'
  | 'lifeWidget_moods'
  | 'lifeWidget_events'
  | 'lifeWidgetChangeSince'
  | 'lifeWidgetOpenArea'
  | 'lifeWidgetOpenLog'
  | 'lifeWidgetLogEmpty'
  | 'lifeWidgetQuiet'
  | 'lifeWidgetEntries'
  | 'lifeWidgetAverageMood'
  | 'lifeWidgetMoodsEmpty'
  | 'lifeWidgetEventsEmpty'
  | 'lifeWidgetKind_tags'
  | 'lifeWidgetKindHelp_tags'
  | 'lifeWidget_tags'
  | 'lifeWidgetTagsEmpty'
  | 'lifeWidgetTagEntries_one'
  | 'lifeWidgetTagEntries_other'
  | 'lifeWidgetEventsYear'
  | 'lifeWidgetOpenTimeline';

export const lifeDashboardTranslations: Record<Language, Record<LifeDashboardTranslationKey, string>> = {
  en: {
    lifeDashboardsTitle: 'Dashboards',
    lifeDashboardsIntro: 'Your life at a glance: the charts, scores, goals and habits you choose, on one page or several.',
    lifeDashboardsOpen: 'Dashboards',
    lifeDashboardsTabs: 'Your dashboards',
    lifeDashboardsArrange: 'Arrange',
    lifeDashboardsDone: 'Done arranging',
    lifeDashboardsOrder: 'Order of the dashboards',
    lifeDashboardsReordered: 'Dashboards reordered.',
    lifeDashboardsEmptyTitle: 'Your first dashboard',
    lifeDashboardsEmpty: 'A dashboard gathers what you want to see together: your life and area scores, the wheel of life, a metric’s trend, a net worth, a log’s latest items, your goals, your habits, and your journal’s writing and moods.',
    lifeDashboardAdd: 'Add a dashboard',
    lifeDashboardAddTitle: 'New dashboard',
    lifeDashboardAdded: 'Dashboard {name} added.',
    lifeDashboardName: 'Name',
    lifeDashboardNamePlaceholder: 'Overview, Health, Money…',
    lifeDashboardNameRequired: 'Give the dashboard a name.',
    lifeDashboardRename: 'Rename',
    lifeDashboardRenameTitle: 'Rename {name}',
    lifeDashboardRenamed: 'Dashboard renamed {name}.',
    lifeDashboardDelete: 'Delete this dashboard',
    lifeDashboardDeleteTitle: 'Delete this dashboard?',
    lifeDashboardDeleteMessage: '{name} and its widgets will be deleted. What they show stays as it is.',
    lifeDashboardDeleted: 'Dashboard {name} deleted.',
    lifeDashboardStart: 'Start with an overview',
    lifeDashboardStartEmpty: 'Start from an empty one',
    lifeDashboardStarterName: 'Overview',
    lifeDashboardNoWidgets: 'No widget on this dashboard yet. Choose Arrange to add one.',
    lifeWidgetAdd: 'Add a widget',
    lifeWidgetAddTitle: 'New widget',
    lifeWidgetEditTitle: 'Change the widget',
    lifeWidgetKind: 'What it shows',
    lifeWidgetKind_metric: 'A metric’s chart',
    lifeWidgetKind_latest: 'A metric’s latest value',
    lifeWidgetKind_scores: 'Life and area scores',
    lifeWidgetKind_wheel: 'Wheel of life',
    lifeWidgetKind_log: 'A log’s latest items',
    lifeWidgetKind_goals: 'Goals',
    lifeWidgetKind_habits: 'Habits',
    lifeWidgetKind_activity: 'Writing activity',
    lifeWidgetKind_moods: 'Moods',
    lifeWidgetKind_events: 'Life events',
    lifeWidgetKindHelp_metric: 'A metric over time, as lines, bars or a heatmap of years by months.',
    lifeWidgetKindHelp_latest: 'The latest value of a metric, such as your net worth, and how it changed in a year.',
    lifeWidgetKindHelp_scores: 'Your life score and each area’s over the last months, quarters or years.',
    lifeWidgetKindHelp_wheel: 'Every area’s score this month, quarter or year, beside the one before.',
    lifeWidgetKindHelp_log: 'The latest items done or under way in a log.',
    lifeWidgetKindHelp_goals: 'Your goals and where each stands.',
    lifeWidgetKindHelp_habits: 'Your habits to check off, with their streaks.',
    lifeWidgetKindHelp_activity: 'How many entries you wrote each month over the last year.',
    lifeWidgetKindHelp_moods: 'Your average mood each month over the last year.',
    lifeWidgetKindHelp_events: 'Your latest life events, and the achievements and misfortunes of this year so far.',
    lifeWidgetMetric: 'Metric',
    lifeWidgetLog: 'Log',
    lifeWidgetChoose: 'Choose…',
    lifeWidgetChart: 'Chart',
    lifeWidgetChart_line: 'Lines',
    lifeWidgetChart_bar: 'Bars',
    lifeWidgetChart_stacked: 'Stacked bars',
    lifeWidgetChart_pie: 'Pie',
    lifeWidgetChart_heatmap: 'Heatmap',
    lifeWidgetChart_calendar: 'Calendar',
    lifeCalendarSummary: '{name}: {count} recorded days from {from} to {to}.',
    lifeCalendarDay: 'Day',
    lifePieShare: 'Share',
    lifePieScore: 'Score',
    lifePiePeriods: 'Periods',
    lifeWidgetMetricRequired: 'Choose the metric this widget shows.',
    lifeWidgetLogRequired: 'Choose the log this widget shows.',
    lifeWidgetAdded: 'Widget added.',
    lifeWidgetSaved: 'Widget changed.',
    lifeWidgetRemoved: '{name} taken off the dashboard.',
    lifeWidgetMoved: '{name} moved to place {position}.',
    lifeWidgetRemove: 'Take off',
    lifeWidgetRemoveTitle: 'Take this widget off?',
    lifeWidgetRemoveMessage: '{name} will be taken off this dashboard. What it shows stays as it is.',
    lifeWidgetEditNamed: 'Change {name}',
    lifeWidgetRemoveNamed: 'Take {name} off the dashboard',
    lifeWidgetLimit: 'A dashboard holds {limit} widgets. Take one off to add another.',
    lifeWidgetGone: 'What this widget showed is no longer there.',
    lifeWidgetSensitiveHidden: 'Hidden on dashboards because its area is marked sensitive.',
    lifeWidget_wheel: 'Wheel of life',
    lifeWidget_goals: 'Goals',
    lifeWidget_habits: 'Habits',
    lifeWidget_activity: 'Writing activity',
    lifeWidget_moods: 'Moods',
    lifeWidget_events: 'Life events',
    lifeWidgetChangeSince: '{change} since {period}',
    lifeWidgetOpenArea: 'Open {name}',
    lifeWidgetOpenLog: 'Open {name}',
    lifeWidgetLogEmpty: 'Nothing done or under way in this log yet.',
    lifeWidgetQuiet: 'Quiet mode leaves out how much you write.',
    lifeWidgetEntries: 'Entries',
    lifeWidgetAverageMood: 'Average mood',
    lifeWidgetMoodsEmpty: 'No mood recorded in the last year.',
    lifeWidgetEventsEmpty: 'No life event yet: mark an entry as one from its More actions menu, or write it from the Achievement or Misfortune template.',
    lifeWidgetKind_tags: 'Journal tags',
    lifeWidgetKindHelp_tags: 'The tags you used most in your journal over the last twelve months, with how many entries carry each.',
    lifeWidget_tags: 'Journal tags',
    lifeWidgetTagsEmpty: 'No tag in your journal over the last twelve months.',
    lifeWidgetTagEntries_one: '{count} entry',
    lifeWidgetTagEntries_other: '{count} entries',
    lifeWidgetEventsYear: '{year} so far: achievements {achievements} · misfortunes {misfortunes}',
    lifeWidgetOpenTimeline: 'Open the life timeline',
  },
  fr: {
    lifeDashboardsTitle: 'Tableaux de bord',
    lifeDashboardsIntro: 'Votre vie en un coup d’œil : les graphiques, scores, objectifs et habitudes que vous choisissez, sur une page ou plusieurs.',
    lifeDashboardsOpen: 'Tableaux de bord',
    lifeDashboardsTabs: 'Vos tableaux de bord',
    lifeDashboardsArrange: 'Organiser',
    lifeDashboardsDone: 'Terminer',
    lifeDashboardsOrder: 'Ordre des tableaux de bord',
    lifeDashboardsReordered: 'Tableaux de bord réordonnés.',
    lifeDashboardsEmptyTitle: 'Votre premier tableau de bord',
    lifeDashboardsEmpty: 'Un tableau de bord rassemble ce que vous voulez voir ensemble : votre score de vie et ceux des domaines, la roue de la vie, l’évolution d’un indicateur, un patrimoine net, les derniers éléments d’un carnet, vos objectifs, vos habitudes, et l’écriture et les humeurs de votre journal.',
    lifeDashboardAdd: 'Ajouter un tableau de bord',
    lifeDashboardAddTitle: 'Nouveau tableau de bord',
    lifeDashboardAdded: 'Tableau de bord {name} ajouté.',
    lifeDashboardName: 'Nom',
    lifeDashboardNamePlaceholder: 'Vue d’ensemble, Santé, Argent…',
    lifeDashboardNameRequired: 'Donnez un nom au tableau de bord.',
    lifeDashboardRename: 'Renommer',
    lifeDashboardRenameTitle: 'Renommer {name}',
    lifeDashboardRenamed: 'Tableau de bord renommé {name}.',
    lifeDashboardDelete: 'Supprimer ce tableau de bord',
    lifeDashboardDeleteTitle: 'Supprimer ce tableau de bord ?',
    lifeDashboardDeleteMessage: '{name} et ses widgets seront supprimés. Ce qu’ils montrent reste tel quel.',
    lifeDashboardDeleted: 'Tableau de bord {name} supprimé.',
    lifeDashboardStart: 'Commencer par une vue d’ensemble',
    lifeDashboardStartEmpty: 'Partir d’un tableau vide',
    lifeDashboardStarterName: 'Vue d’ensemble',
    lifeDashboardNoWidgets: 'Pas encore de widget sur ce tableau de bord. Choisissez Organiser pour en ajouter un.',
    lifeWidgetAdd: 'Ajouter un widget',
    lifeWidgetAddTitle: 'Nouveau widget',
    lifeWidgetEditTitle: 'Modifier le widget',
    lifeWidgetKind: 'Ce qu’il montre',
    lifeWidgetKind_metric: 'Le graphique d’un indicateur',
    lifeWidgetKind_latest: 'La dernière valeur d’un indicateur',
    lifeWidgetKind_scores: 'Scores de vie et des domaines',
    lifeWidgetKind_wheel: 'Roue de la vie',
    lifeWidgetKind_log: 'Les derniers éléments d’un carnet',
    lifeWidgetKind_goals: 'Objectifs',
    lifeWidgetKind_habits: 'Habitudes',
    lifeWidgetKind_activity: 'Activité d’écriture',
    lifeWidgetKind_moods: 'Humeurs',
    lifeWidgetKind_events: 'Événements de vie',
    lifeWidgetKindHelp_metric: 'Un indicateur au fil du temps, en lignes, en barres ou en carte de chaleur des années par mois.',
    lifeWidgetKindHelp_latest: 'La dernière valeur d’un indicateur, comme votre patrimoine net, et comment elle a changé en un an.',
    lifeWidgetKindHelp_scores: 'Votre score de vie et celui de chaque domaine sur les derniers mois, trimestres ou années.',
    lifeWidgetKindHelp_wheel: 'Le score de chaque domaine ce mois-ci, ce trimestre ou cette année, à côté du précédent.',
    lifeWidgetKindHelp_log: 'Les derniers éléments faits ou en cours d’un carnet.',
    lifeWidgetKindHelp_goals: 'Vos objectifs et où en est chacun.',
    lifeWidgetKindHelp_habits: 'Vos habitudes à cocher, avec leurs séries.',
    lifeWidgetKindHelp_activity: 'Combien d’entrées vous avez écrites chaque mois sur la dernière année.',
    lifeWidgetKindHelp_moods: 'Votre humeur moyenne chaque mois sur la dernière année.',
    lifeWidgetKindHelp_events: 'Vos derniers événements de vie, et les réussites et coups durs de l’année jusqu’ici.',
    lifeWidgetMetric: 'Indicateur',
    lifeWidgetLog: 'Carnet',
    lifeWidgetChoose: 'Choisir…',
    lifeWidgetChart: 'Graphique',
    lifeWidgetChart_line: 'Lignes',
    lifeWidgetChart_bar: 'Barres',
    lifeWidgetChart_stacked: 'Barres empilées',
    lifeWidgetChart_pie: 'Camembert',
    lifeWidgetChart_heatmap: 'Carte de chaleur',
    lifeWidgetChart_calendar: 'Calendrier',
    lifeCalendarSummary: '{name} : {count} jours renseignés du {from} au {to}.',
    lifeCalendarDay: 'Jour',
    lifePieShare: 'Part',
    lifePieScore: 'Score',
    lifePiePeriods: 'Périodes',
    lifeWidgetMetricRequired: 'Choisissez l’indicateur que montre ce widget.',
    lifeWidgetLogRequired: 'Choisissez le carnet que montre ce widget.',
    lifeWidgetAdded: 'Widget ajouté.',
    lifeWidgetSaved: 'Widget modifié.',
    lifeWidgetRemoved: '{name} retiré du tableau de bord.',
    lifeWidgetMoved: '{name} déplacé en position {position}.',
    lifeWidgetRemove: 'Retirer',
    lifeWidgetRemoveTitle: 'Retirer ce widget ?',
    lifeWidgetRemoveMessage: '{name} sera retiré de ce tableau de bord. Ce qu’il montre reste tel quel.',
    lifeWidgetEditNamed: 'Modifier {name}',
    lifeWidgetRemoveNamed: 'Retirer {name} du tableau de bord',
    lifeWidgetLimit: 'Un tableau de bord contient {limit} widgets. Retirez-en un pour en ajouter un autre.',
    lifeWidgetGone: 'Ce que montrait ce widget n’existe plus.',
    lifeWidgetSensitiveHidden: 'Masqué sur les tableaux de bord car son domaine est marqué comme sensible.',
    lifeWidget_wheel: 'Roue de la vie',
    lifeWidget_goals: 'Objectifs',
    lifeWidget_habits: 'Habitudes',
    lifeWidget_activity: 'Activité d’écriture',
    lifeWidget_moods: 'Humeurs',
    lifeWidget_events: 'Événements de vie',
    lifeWidgetChangeSince: '{change} depuis {period}',
    lifeWidgetOpenArea: 'Ouvrir {name}',
    lifeWidgetOpenLog: 'Ouvrir {name}',
    lifeWidgetLogEmpty: 'Rien de fait ou en cours dans ce carnet pour l’instant.',
    lifeWidgetQuiet: 'Le mode calme laisse de côté combien vous écrivez.',
    lifeWidgetEntries: 'Entrées',
    lifeWidgetAverageMood: 'Humeur moyenne',
    lifeWidgetMoodsEmpty: 'Aucune humeur notée sur la dernière année.',
    lifeWidgetEventsEmpty: 'Aucun événement de vie pour l’instant : marquez une entrée depuis son menu Plus d’actions, ou écrivez-la avec le modèle Réussite ou Coup dur.',
    lifeWidgetKind_tags: 'Tags du journal',
    lifeWidgetKindHelp_tags: 'Les tags les plus utilisés dans votre journal ces douze derniers mois, avec le nombre d’entrées de chacun.',
    lifeWidget_tags: 'Tags du journal',
    lifeWidgetTagsEmpty: 'Aucun tag dans votre journal ces douze derniers mois.',
    lifeWidgetTagEntries_one: '{count} entrée',
    lifeWidgetTagEntries_other: '{count} entrées',
    lifeWidgetEventsYear: '{year} jusqu’ici : réussites {achievements} · coups durs {misfortunes}',
    lifeWidgetOpenTimeline: 'Ouvrir la frise de vie',
  },
  es: {
    lifeDashboardsTitle: 'Paneles',
    lifeDashboardsIntro: 'Tu vida de un vistazo: los gráficos, puntuaciones, objetivos y hábitos que elijas, en una página o en varias.',
    lifeDashboardsOpen: 'Paneles',
    lifeDashboardsTabs: 'Tus paneles',
    lifeDashboardsArrange: 'Organizar',
    lifeDashboardsDone: 'Terminar',
    lifeDashboardsOrder: 'Orden de los paneles',
    lifeDashboardsReordered: 'Paneles reordenados.',
    lifeDashboardsEmptyTitle: 'Tu primer panel',
    lifeDashboardsEmpty: 'Un panel reúne lo que quieres ver junto: tu puntuación vital y las de los ámbitos, la rueda de la vida, la evolución de un indicador, un patrimonio neto, los últimos elementos de un registro, tus objetivos, tus hábitos, y la escritura y los estados de ánimo de tu diario.',
    lifeDashboardAdd: 'Añadir un panel',
    lifeDashboardAddTitle: 'Nuevo panel',
    lifeDashboardAdded: 'Panel {name} añadido.',
    lifeDashboardName: 'Nombre',
    lifeDashboardNamePlaceholder: 'Resumen, Salud, Dinero…',
    lifeDashboardNameRequired: 'Ponle un nombre al panel.',
    lifeDashboardRename: 'Cambiar el nombre',
    lifeDashboardRenameTitle: 'Cambiar el nombre de {name}',
    lifeDashboardRenamed: 'Panel renombrado {name}.',
    lifeDashboardDelete: 'Eliminar este panel',
    lifeDashboardDeleteTitle: '¿Eliminar este panel?',
    lifeDashboardDeleteMessage: '{name} y sus widgets se eliminarán. Lo que muestran queda como está.',
    lifeDashboardDeleted: 'Panel {name} eliminado.',
    lifeDashboardStart: 'Empezar con un resumen',
    lifeDashboardStartEmpty: 'Empezar con uno vacío',
    lifeDashboardStarterName: 'Resumen',
    lifeDashboardNoWidgets: 'Todavía no hay widgets en este panel. Elige Organizar para añadir uno.',
    lifeWidgetAdd: 'Añadir un widget',
    lifeWidgetAddTitle: 'Nuevo widget',
    lifeWidgetEditTitle: 'Cambiar el widget',
    lifeWidgetKind: 'Lo que muestra',
    lifeWidgetKind_metric: 'El gráfico de un indicador',
    lifeWidgetKind_latest: 'El último valor de un indicador',
    lifeWidgetKind_scores: 'Puntuaciones vital y de los ámbitos',
    lifeWidgetKind_wheel: 'Rueda de la vida',
    lifeWidgetKind_log: 'Los últimos elementos de un registro',
    lifeWidgetKind_goals: 'Objetivos',
    lifeWidgetKind_habits: 'Hábitos',
    lifeWidgetKind_activity: 'Actividad de escritura',
    lifeWidgetKind_moods: 'Estados de ánimo',
    lifeWidgetKind_events: 'Acontecimientos vitales',
    lifeWidgetKindHelp_metric: 'Un indicador a lo largo del tiempo, en líneas, barras o un mapa de calor de años por meses.',
    lifeWidgetKindHelp_latest: 'El último valor de un indicador, como tu patrimonio neto, y cómo cambió en un año.',
    lifeWidgetKindHelp_scores: 'Tu puntuación vital y la de cada ámbito en los últimos meses, trimestres o años.',
    lifeWidgetKindHelp_wheel: 'La puntuación de cada ámbito este mes, trimestre o año, junto a la anterior.',
    lifeWidgetKindHelp_log: 'Los últimos elementos hechos o en curso de un registro.',
    lifeWidgetKindHelp_goals: 'Tus objetivos y cómo va cada uno.',
    lifeWidgetKindHelp_habits: 'Tus hábitos para marcar, con sus rachas.',
    lifeWidgetKindHelp_activity: 'Cuántas entradas escribiste cada mes en el último año.',
    lifeWidgetKindHelp_moods: 'Tu estado de ánimo medio cada mes en el último año.',
    lifeWidgetKindHelp_events: 'Tus últimos acontecimientos vitales, y los logros y reveses del año hasta ahora.',
    lifeWidgetMetric: 'Indicador',
    lifeWidgetLog: 'Registro',
    lifeWidgetChoose: 'Elegir…',
    lifeWidgetChart: 'Gráfico',
    lifeWidgetChart_line: 'Líneas',
    lifeWidgetChart_bar: 'Barras',
    lifeWidgetChart_stacked: 'Barras apiladas',
    lifeWidgetChart_pie: 'Gráfico circular',
    lifeWidgetChart_heatmap: 'Mapa de calor',
    lifeWidgetChart_calendar: 'Calendario',
    lifeCalendarSummary: '{name}: {count} días registrados del {from} al {to}.',
    lifeCalendarDay: 'Día',
    lifePieShare: 'Proporción',
    lifePieScore: 'Puntuación',
    lifePiePeriods: 'Periodos',
    lifeWidgetMetricRequired: 'Elige el indicador que muestra este widget.',
    lifeWidgetLogRequired: 'Elige el registro que muestra este widget.',
    lifeWidgetAdded: 'Widget añadido.',
    lifeWidgetSaved: 'Widget cambiado.',
    lifeWidgetRemoved: '{name} quitado del panel.',
    lifeWidgetMoved: '{name} movido a la posición {position}.',
    lifeWidgetRemove: 'Quitar',
    lifeWidgetRemoveTitle: '¿Quitar este widget?',
    lifeWidgetRemoveMessage: '{name} se quitará de este panel. Lo que muestra queda como está.',
    lifeWidgetEditNamed: 'Cambiar {name}',
    lifeWidgetRemoveNamed: 'Quitar {name} del panel',
    lifeWidgetLimit: 'Un panel tiene {limit} widgets. Quita uno para añadir otro.',
    lifeWidgetGone: 'Lo que mostraba este widget ya no existe.',
    lifeWidgetSensitiveHidden: 'Oculto en los paneles porque su ámbito está marcado como sensible.',
    lifeWidget_wheel: 'Rueda de la vida',
    lifeWidget_goals: 'Objetivos',
    lifeWidget_habits: 'Hábitos',
    lifeWidget_activity: 'Actividad de escritura',
    lifeWidget_moods: 'Estados de ánimo',
    lifeWidget_events: 'Acontecimientos vitales',
    lifeWidgetChangeSince: '{change} desde {period}',
    lifeWidgetOpenArea: 'Abrir {name}',
    lifeWidgetOpenLog: 'Abrir {name}',
    lifeWidgetLogEmpty: 'Todavía no hay nada hecho ni en curso en este registro.',
    lifeWidgetQuiet: 'El modo tranquilo deja fuera cuánto escribes.',
    lifeWidgetEntries: 'Entradas',
    lifeWidgetAverageMood: 'Estado de ánimo medio',
    lifeWidgetMoodsEmpty: 'Ningún estado de ánimo registrado en el último año.',
    lifeWidgetEventsEmpty: 'Aún no hay acontecimientos vitales: marca una entrada desde su menú Más acciones, o escríbela con la plantilla Logro o Revés.',
    lifeWidgetKind_tags: 'Etiquetas del diario',
    lifeWidgetKindHelp_tags: 'Las etiquetas que más usaste en tu diario en los últimos doce meses, con cuántas entradas lleva cada una.',
    lifeWidget_tags: 'Etiquetas del diario',
    lifeWidgetTagsEmpty: 'Ninguna etiqueta en tu diario en los últimos doce meses.',
    lifeWidgetTagEntries_one: '{count} entrada',
    lifeWidgetTagEntries_other: '{count} entradas',
    lifeWidgetEventsYear: '{year} hasta ahora: logros {achievements} · reveses {misfortunes}',
    lifeWidgetOpenTimeline: 'Abrir la línea de vida',
  },
};
