import type { Language } from './translations';
import type { ApiErrorTranslationKey } from './translations.apiErrors';

/** The API error codes of Life tracking (Life ERP, ADR 0029): areas, sub-areas, metrics and their values, and logs. */
export type LifeApiErrorTranslationKey = Extract<
  ApiErrorTranslationKey,
  | 'apiError_LIFE_AREA_NOT_FOUND'
  | 'apiError_LIFE_AREA_NAME_TAKEN'
  | 'apiError_LIFE_AREA_LIMIT_REACHED'
  | 'apiError_LIFE_SUB_AREA_NOT_FOUND'
  | 'apiError_LIFE_SUB_AREA_NAME_TAKEN'
  | 'apiError_LIFE_SUB_AREA_LIMIT_REACHED'
  | 'apiError_LIFE_METRIC_NOT_FOUND'
  | 'apiError_LIFE_METRIC_NAME_TAKEN'
  | 'apiError_LIFE_METRIC_LIMIT_REACHED'
  | 'apiError_LIFE_METRIC_SCALE_INVALID'
  | 'apiError_LIFE_METRIC_HAS_VALUES'
  | 'apiError_LIFE_METRIC_VALUES_OUT_OF_RANGE'
  | 'apiError_LIFE_METRIC_ARCHIVED'
  | 'apiError_LIFE_ORDER_INVALID'
  | 'apiError_LIFE_PERIOD_INVALID'
  | 'apiError_LIFE_VALUE_OUT_OF_RANGE'
  | 'apiError_LIFE_TEMPLATE_UNKNOWN'
  | 'apiError_LIFE_SCALE_NOT_FOUND'
  | 'apiError_LIFE_SCALE_NAME_TAKEN'
  | 'apiError_LIFE_SCALE_LIMIT_REACHED'
  | 'apiError_LIFE_DATES_INVALID'
  | 'apiError_LIFE_METRIC_SUCCEEDED'
  | 'apiError_LIFE_LOG_NOT_FOUND'
  | 'apiError_LIFE_LOG_NAME_TAKEN'
  | 'apiError_LIFE_LOG_LIMIT_REACHED'
  | 'apiError_LIFE_LOG_ARCHIVED'
  | 'apiError_LIFE_LOG_FIELD_NOT_FOUND'
  | 'apiError_LIFE_LOG_FIELD_NAME_TAKEN'
  | 'apiError_LIFE_LOG_FIELD_LIMIT_REACHED'
  | 'apiError_LIFE_LOG_FIELD_HAS_VALUES'
  | 'apiError_LIFE_LOG_ITEM_NOT_FOUND'
  | 'apiError_LIFE_LOG_ITEM_LIMIT_REACHED'
  | 'apiError_LIFE_LOG_VALUE_INVALID'
  | 'apiError_LIFE_ENTRY_LINK_NOT_FOUND'
  | 'apiError_LIFE_ENTRY_LINK_LIMIT_REACHED'
  | 'apiError_LIFE_COUNTER_SOURCE_REQUIRED'
  | 'apiError_LIFE_COUNTER_COUNTED'
  | 'apiError_LIFE_MOOD_RECORDED'
  | 'apiError_LIFE_REFLECTION_LIMIT_REACHED'
  | 'apiError_LIFE_REFLECTION_NOT_FOUND'
  | 'apiError_LIFE_FORMULA_INVALID'
  | 'apiError_LIFE_FORMULA_LOOP'
  | 'apiError_LIFE_FORMULA_CALCULATED'
  | 'apiError_LIFE_METRIC_USED_IN_FORMULA'
  | 'apiError_LIFE_LOG_FEED_INVALID'
  | 'apiError_LIFE_LOG_FED'
  | 'apiError_LIFE_LOG_FEEDS_METRIC'
  | 'apiError_LIFE_METRIC_TARGET_INVALID'
  | 'apiError_LIFE_METRIC_HABIT_INVALID'
  | 'apiError_LIFE_METRIC_PLAN_INVALID'
  | 'apiError_LIFE_GOAL_NOT_FOUND'
  | 'apiError_LIFE_GOAL_INVALID'
  | 'apiError_LIFE_GOAL_LIMIT_REACHED'
  | 'apiError_LIFE_DASHBOARD_NOT_FOUND'
  | 'apiError_LIFE_DASHBOARD_LIMIT_REACHED'
  | 'apiError_LIFE_WIDGET_NOT_FOUND'
  | 'apiError_LIFE_WIDGET_LIMIT_REACHED'
  | 'apiError_LIFE_WIDGET_INVALID'
  | 'apiError_LIFE_EVENT_NOT_FOUND'
  | 'apiError_LIFE_EVENT_LIMIT_REACHED'
  | 'apiError_LIFE_OUTLOOK_LIMIT_REACHED'
>;

export const lifeApiErrorsTranslations: Record<Language, Record<LifeApiErrorTranslationKey, string>> = {
  en: {
    apiError_LIFE_AREA_NOT_FOUND: 'This area no longer exists.',
    apiError_LIFE_AREA_NAME_TAKEN: 'You already have an area with this name.',
    apiError_LIFE_AREA_LIMIT_REACHED: 'You have reached the most areas you can have. Delete one to add another.',
    apiError_LIFE_SUB_AREA_NOT_FOUND: 'This sub-area no longer exists in this area.',
    apiError_LIFE_SUB_AREA_NAME_TAKEN: 'This area already has a sub-area with this name.',
    apiError_LIFE_SUB_AREA_LIMIT_REACHED: 'This area has the most sub-areas it can have.',
    apiError_LIFE_METRIC_NOT_FOUND: 'This metric no longer exists.',
    apiError_LIFE_METRIC_NAME_TAKEN: 'This area already has a metric with this name.',
    apiError_LIFE_METRIC_LIMIT_REACHED: 'This area has the most metrics it can have.',
    apiError_LIFE_METRIC_SCALE_INVALID: 'This scale or range is not valid. Check the lowest and highest values.',
    apiError_LIFE_METRIC_HAS_VALUES: 'This metric already has values, so its type, how often it is tracked and a duration’s unit stay as they are.',
    apiError_LIFE_METRIC_VALUES_OUT_OF_RANGE: 'Some values already recorded fall outside this scale or range, or use an option you removed. Change them first.',
    apiError_LIFE_METRIC_ARCHIVED: 'This metric is archived. Restore it to change its values.',
    apiError_LIFE_ORDER_INVALID: 'The list changed elsewhere. Reload the page and try again.',
    apiError_LIFE_PERIOD_INVALID: 'This period does not match how often the metric is tracked.',
    apiError_LIFE_VALUE_OUT_OF_RANGE: 'This value is not one the metric takes.',
    apiError_LIFE_TEMPLATE_UNKNOWN: 'This template has changed since the page was opened. Reload and try again.',
    apiError_LIFE_SCALE_NOT_FOUND: 'This scale no longer exists.',
    apiError_LIFE_SCALE_NAME_TAKEN: 'You already have a scale with this name.',
    apiError_LIFE_SCALE_LIMIT_REACHED: 'You have reached the most scales you can have. Delete one to add another.',
    apiError_LIFE_DATES_INVALID: 'These dates do not work: the end comes before the start, or a year is before 1900 or after 2100.',
    apiError_LIFE_METRIC_SUCCEEDED: 'This metric has already been redefined. Change the metric that took its place.',
    apiError_LIFE_LOG_NOT_FOUND: 'This log no longer exists.',
    apiError_LIFE_LOG_NAME_TAKEN: 'This area already has a log with this name.',
    apiError_LIFE_LOG_LIMIT_REACHED: 'This area has the most logs it can have.',
    apiError_LIFE_LOG_ARCHIVED: 'This log is archived. Restore it to change its items.',
    apiError_LIFE_LOG_FIELD_NOT_FOUND: 'This field no longer exists in this log.',
    apiError_LIFE_LOG_FIELD_NAME_TAKEN: 'This log already has a field with this name.',
    apiError_LIFE_LOG_FIELD_LIMIT_REACHED: 'This log has the most fields it can have.',
    apiError_LIFE_LOG_FIELD_HAS_VALUES: 'Items already fill this field, so its type stays as it is.',
    apiError_LIFE_LOG_ITEM_NOT_FOUND: 'This item no longer exists.',
    apiError_LIFE_LOG_ITEM_LIMIT_REACHED: 'This log has the most items it can hold.',
    apiError_LIFE_LOG_VALUE_INVALID: 'A value is not one its field takes.',
    apiError_LIFE_ENTRY_LINK_NOT_FOUND: 'This note is no longer linked to the value.',
    apiError_LIFE_ENTRY_LINK_LIMIT_REACHED: 'A value holds at most 20 notes, and an entry is a note on 20 values at most.',
    apiError_LIFE_COUNTER_SOURCE_REQUIRED: 'A counter counts the entries of at least one tag, person or group.',
    apiError_LIFE_COUNTER_COUNTED: 'This period has entries: the counter counts them itself.',
    apiError_LIFE_MOOD_RECORDED: 'This period has entries with a mood: the mood metric averages them itself.',
    apiError_LIFE_REFLECTION_LIMIT_REACHED: 'A day’s check-in keeps 20 reflections at most.',
    apiError_LIFE_REFLECTION_NOT_FOUND: 'This reflection no longer exists.',
    apiError_LIFE_FORMULA_INVALID: 'This formula cannot be calculated: check the metrics and functions it names.',
    apiError_LIFE_FORMULA_LOOP: 'This formula would read itself through another formula.',
    apiError_LIFE_FORMULA_CALCULATED: 'A calculated metric works its values out itself: change its formula or the metrics it reads.',
    apiError_LIFE_METRIC_USED_IN_FORMULA: 'A calculated metric reads this one: change its formula first.',
    apiError_LIFE_LOG_FEED_INVALID: 'A metric fed by a log counts the items of one of your logs, or adds up one of its number or amount fields.',
    apiError_LIFE_LOG_FED: 'This period has items in the log: the metric adds them up itself.',
    apiError_LIFE_LOG_FEEDS_METRIC: 'A metric is fed by this log or field: change that metric first.',
    apiError_LIFE_METRIC_TARGET_INVALID: 'A target is a value the metric takes, on a metric holding numbers where one way is better.',
    apiError_LIFE_METRIC_HABIT_INVALID: 'Only a daily or weekly yes or no metric can be a habit.',
    apiError_LIFE_METRIC_PLAN_INVALID: 'The week’s program plans a daily yes or no, or a number of days counted each week or less often.',
    apiError_LIFE_GOAL_NOT_FOUND: 'This goal no longer exists.',
    apiError_LIFE_GOAL_INVALID: 'This goal cannot be measured: check what it measures and its span.',
    apiError_LIFE_GOAL_LIMIT_REACHED: 'You have reached the most goals you can have. Let one go to set another.',
    apiError_LIFE_DASHBOARD_NOT_FOUND: 'This dashboard no longer exists.',
    apiError_LIFE_DASHBOARD_LIMIT_REACHED: 'You have reached the most dashboards you can have. Delete one to add another.',
    apiError_LIFE_WIDGET_NOT_FOUND: 'This widget is no longer on the dashboard.',
    apiError_LIFE_WIDGET_LIMIT_REACHED: 'This dashboard holds as many widgets as it can. Take one off to add another.',
    apiError_LIFE_WIDGET_INVALID: 'This widget cannot show that: check its metric or log, its chart and its periods.',
    apiError_LIFE_EVENT_NOT_FOUND: 'This entry is no longer marked as a life event.',
    apiError_LIFE_EVENT_LIMIT_REACHED: 'You have marked as many life events as you can. Take the mark off one to add another.',
    apiError_LIFE_OUTLOOK_LIMIT_REACHED: 'You have written as many year outlooks as you can. Clear an old one to write another.',
  },
  fr: {
    apiError_LIFE_AREA_NOT_FOUND: 'Ce domaine n’existe plus.',
    apiError_LIFE_AREA_NAME_TAKEN: 'Vous avez déjà un domaine portant ce nom.',
    apiError_LIFE_AREA_LIMIT_REACHED: 'Vous avez atteint le nombre maximal de domaines. Supprimez-en un pour en ajouter un autre.',
    apiError_LIFE_SUB_AREA_NOT_FOUND: 'Ce sous-domaine n’existe plus dans ce domaine.',
    apiError_LIFE_SUB_AREA_NAME_TAKEN: 'Ce domaine a déjà un sous-domaine portant ce nom.',
    apiError_LIFE_SUB_AREA_LIMIT_REACHED: 'Ce domaine a atteint le nombre maximal de sous-domaines.',
    apiError_LIFE_METRIC_NOT_FOUND: 'Cet indicateur n’existe plus.',
    apiError_LIFE_METRIC_NAME_TAKEN: 'Ce domaine a déjà un indicateur portant ce nom.',
    apiError_LIFE_METRIC_LIMIT_REACHED: 'Ce domaine a atteint le nombre maximal d’indicateurs.',
    apiError_LIFE_METRIC_SCALE_INVALID: 'Cette échelle ou cette plage n’est pas valide. Vérifiez les valeurs la plus basse et la plus haute.',
    apiError_LIFE_METRIC_HAS_VALUES: 'Cet indicateur a déjà des valeurs : son type, sa fréquence et l’unité d’une durée ne changent plus.',
    apiError_LIFE_METRIC_VALUES_OUT_OF_RANGE: 'Des valeurs déjà saisies sortent de cette échelle ou de cette plage, ou utilisent une option retirée. Modifiez-les d’abord.',
    apiError_LIFE_METRIC_ARCHIVED: 'Cet indicateur est archivé. Restaurez-le pour modifier ses valeurs.',
    apiError_LIFE_ORDER_INVALID: 'La liste a changé ailleurs. Rechargez la page et réessayez.',
    apiError_LIFE_PERIOD_INVALID: 'Cette période ne correspond pas à la fréquence de l’indicateur.',
    apiError_LIFE_VALUE_OUT_OF_RANGE: 'Cet indicateur ne prend pas cette valeur.',
    apiError_LIFE_TEMPLATE_UNKNOWN: 'Ce modèle a changé depuis l’ouverture de la page. Rechargez-la et réessayez.',
    apiError_LIFE_SCALE_NOT_FOUND: 'Cette échelle n’existe plus.',
    apiError_LIFE_SCALE_NAME_TAKEN: 'Vous avez déjà une échelle portant ce nom.',
    apiError_LIFE_SCALE_LIMIT_REACHED: 'Vous avez atteint le nombre maximal d’échelles. Supprimez-en une pour en ajouter une autre.',
    apiError_LIFE_DATES_INVALID: 'Ces dates ne conviennent pas : la fin précède le début, ou une année est avant 1900 ou après 2100.',
    apiError_LIFE_METRIC_SUCCEEDED: 'Cet indicateur a déjà été redéfini. Modifiez celui qui l’a remplacé.',
    apiError_LIFE_LOG_NOT_FOUND: 'Ce carnet n’existe plus.',
    apiError_LIFE_LOG_NAME_TAKEN: 'Ce domaine a déjà un carnet portant ce nom.',
    apiError_LIFE_LOG_LIMIT_REACHED: 'Ce domaine a atteint le nombre maximal de carnets.',
    apiError_LIFE_LOG_ARCHIVED: 'Ce carnet est archivé. Restaurez-le pour modifier ses éléments.',
    apiError_LIFE_LOG_FIELD_NOT_FOUND: 'Ce champ n’existe plus dans ce carnet.',
    apiError_LIFE_LOG_FIELD_NAME_TAKEN: 'Ce carnet a déjà un champ portant ce nom.',
    apiError_LIFE_LOG_FIELD_LIMIT_REACHED: 'Ce carnet a atteint le nombre maximal de champs.',
    apiError_LIFE_LOG_FIELD_HAS_VALUES: 'Des éléments remplissent déjà ce champ : son type ne change plus.',
    apiError_LIFE_LOG_ITEM_NOT_FOUND: 'Cet élément n’existe plus.',
    apiError_LIFE_LOG_ITEM_LIMIT_REACHED: 'Ce carnet a atteint le nombre maximal d’éléments.',
    apiError_LIFE_LOG_VALUE_INVALID: 'Une valeur ne convient pas à son champ.',
    apiError_LIFE_ENTRY_LINK_NOT_FOUND: 'Cette note n’est plus liée à la valeur.',
    apiError_LIFE_ENTRY_LINK_LIMIT_REACHED: 'Une valeur a au plus 20 notes, et une entrée est une note sur 20 valeurs au plus.',
    apiError_LIFE_COUNTER_SOURCE_REQUIRED: 'Un compteur compte les entrées d’au moins une étiquette, une personne ou un groupe.',
    apiError_LIFE_COUNTER_COUNTED: 'Cette période a des entrées : le compteur les compte lui-même.',
    apiError_LIFE_MOOD_RECORDED: 'Cette période a des entrées avec une humeur : l’indicateur d’humeur en fait lui-même la moyenne.',
    apiError_LIFE_REFLECTION_LIMIT_REACHED: 'Le point d’un jour garde au plus 20 réflexions.',
    apiError_LIFE_REFLECTION_NOT_FOUND: 'Cette réflexion n’existe plus.',
    apiError_LIFE_FORMULA_INVALID: 'Cette formule ne peut pas être calculée : vérifiez les indicateurs et les fonctions qu’elle nomme.',
    apiError_LIFE_FORMULA_LOOP: 'Cette formule se lirait elle-même à travers une autre formule.',
    apiError_LIFE_FORMULA_CALCULATED: 'Un indicateur calculé trouve ses valeurs lui-même : changez sa formule ou les indicateurs qu’elle lit.',
    apiError_LIFE_METRIC_USED_IN_FORMULA: 'Un indicateur calculé lit celui-ci : changez d’abord sa formule.',
    apiError_LIFE_LOG_FEED_INVALID: 'Un indicateur alimenté par un carnet compte les éléments de l’un de vos carnets, ou additionne l’un de ses champs nombre ou montant.',
    apiError_LIFE_LOG_FED: 'Cette période a des éléments dans le carnet : l’indicateur les additionne lui-même.',
    apiError_LIFE_LOG_FEEDS_METRIC: 'Un indicateur est alimenté par ce carnet ou ce champ : changez d’abord cet indicateur.',
    apiError_LIFE_METRIC_TARGET_INVALID: 'Une cible est une valeur que l’indicateur accepte, sur un indicateur chiffré où un sens est meilleur.',
    apiError_LIFE_METRIC_HABIT_INVALID: 'Seul un indicateur oui ou non quotidien ou hebdomadaire peut être une habitude.',
    apiError_LIFE_METRIC_PLAN_INVALID: 'Le programme de la semaine prévoit un oui ou non quotidien, ou un nombre de jours compté chaque semaine ou moins souvent.',
    apiError_LIFE_GOAL_NOT_FOUND: 'Cet objectif n’existe plus.',
    apiError_LIFE_GOAL_INVALID: 'Cet objectif ne peut pas être mesuré : vérifiez ce qu’il mesure et sa période.',
    apiError_LIFE_GOAL_LIMIT_REACHED: 'Vous avez atteint le nombre maximal d’objectifs. Retirez-en un pour en fixer un autre.',
    apiError_LIFE_DASHBOARD_NOT_FOUND: 'Ce tableau de bord n’existe plus.',
    apiError_LIFE_DASHBOARD_LIMIT_REACHED: 'Vous avez atteint le nombre maximal de tableaux de bord. Supprimez-en un pour en ajouter un autre.',
    apiError_LIFE_WIDGET_NOT_FOUND: 'Ce widget n’est plus sur le tableau de bord.',
    apiError_LIFE_WIDGET_LIMIT_REACHED: 'Ce tableau de bord contient autant de widgets que possible. Retirez-en un pour en ajouter un autre.',
    apiError_LIFE_WIDGET_INVALID: 'Ce widget ne peut pas afficher cela : vérifiez sa mesure ou son journal, son graphique et ses périodes.',
    apiError_LIFE_EVENT_NOT_FOUND: 'Cette entrée n’est plus marquée comme un événement de vie.',
    apiError_LIFE_EVENT_LIMIT_REACHED: 'Vous avez marqué autant d’événements de vie que possible. Retirez la marque d’un événement pour en ajouter un autre.',
    apiError_LIFE_OUTLOOK_LIMIT_REACHED: 'Vous avez écrit autant de perspectives d’année que possible. Videz-en une ancienne pour en écrire une autre.',
  },
  es: {
    apiError_LIFE_AREA_NOT_FOUND: 'Este ámbito ya no existe.',
    apiError_LIFE_AREA_NAME_TAKEN: 'Ya tienes un ámbito con este nombre.',
    apiError_LIFE_AREA_LIMIT_REACHED: 'Has alcanzado el número máximo de ámbitos. Elimina uno para añadir otro.',
    apiError_LIFE_SUB_AREA_NOT_FOUND: 'Este subámbito ya no existe en este ámbito.',
    apiError_LIFE_SUB_AREA_NAME_TAKEN: 'Este ámbito ya tiene un subámbito con este nombre.',
    apiError_LIFE_SUB_AREA_LIMIT_REACHED: 'Este ámbito ha alcanzado el número máximo de subámbitos.',
    apiError_LIFE_METRIC_NOT_FOUND: 'Este indicador ya no existe.',
    apiError_LIFE_METRIC_NAME_TAKEN: 'Este ámbito ya tiene un indicador con este nombre.',
    apiError_LIFE_METRIC_LIMIT_REACHED: 'Este ámbito ha alcanzado el número máximo de indicadores.',
    apiError_LIFE_METRIC_SCALE_INVALID: 'Esta escala o este rango no es válido. Revisa los valores más bajo y más alto.',
    apiError_LIFE_METRIC_HAS_VALUES: 'Este indicador ya tiene valores, así que su tipo, su frecuencia y la unidad de una duración ya no cambian.',
    apiError_LIFE_METRIC_VALUES_OUT_OF_RANGE: 'Algunos valores ya registrados quedan fuera de esta escala o rango, o usan una opción que quitaste. Cámbialos primero.',
    apiError_LIFE_METRIC_ARCHIVED: 'Este indicador está archivado. Restáuralo para cambiar sus valores.',
    apiError_LIFE_ORDER_INVALID: 'La lista cambió en otro lugar. Recarga la página y vuelve a intentarlo.',
    apiError_LIFE_PERIOD_INVALID: 'Este periodo no coincide con la frecuencia del indicador.',
    apiError_LIFE_VALUE_OUT_OF_RANGE: 'Este indicador no admite este valor.',
    apiError_LIFE_TEMPLATE_UNKNOWN: 'Esta plantilla ha cambiado desde que se abrió la página. Vuelve a cargarla e inténtalo de nuevo.',
    apiError_LIFE_SCALE_NOT_FOUND: 'Esta escala ya no existe.',
    apiError_LIFE_SCALE_NAME_TAKEN: 'Ya tienes una escala con este nombre.',
    apiError_LIFE_SCALE_LIMIT_REACHED: 'Has alcanzado el número máximo de escalas. Elimina una para añadir otra.',
    apiError_LIFE_DATES_INVALID: 'Estas fechas no sirven: el final va antes del inicio, o un año es anterior a 1900 o posterior a 2100.',
    apiError_LIFE_METRIC_SUCCEEDED: 'Este indicador ya se redefinió. Cambia el que ocupó su lugar.',
    apiError_LIFE_LOG_NOT_FOUND: 'Este registro ya no existe.',
    apiError_LIFE_LOG_NAME_TAKEN: 'Este ámbito ya tiene un registro con este nombre.',
    apiError_LIFE_LOG_LIMIT_REACHED: 'Este ámbito tiene el máximo de registros posible.',
    apiError_LIFE_LOG_ARCHIVED: 'Este registro está archivado. Restáuralo para cambiar sus elementos.',
    apiError_LIFE_LOG_FIELD_NOT_FOUND: 'Este campo ya no existe en este registro.',
    apiError_LIFE_LOG_FIELD_NAME_TAKEN: 'Este registro ya tiene un campo con este nombre.',
    apiError_LIFE_LOG_FIELD_LIMIT_REACHED: 'Este registro tiene el máximo de campos posible.',
    apiError_LIFE_LOG_FIELD_HAS_VALUES: 'Ya hay elementos que rellenan este campo, así que su tipo no cambia.',
    apiError_LIFE_LOG_ITEM_NOT_FOUND: 'Este elemento ya no existe.',
    apiError_LIFE_LOG_ITEM_LIMIT_REACHED: 'Este registro tiene el máximo de elementos posible.',
    apiError_LIFE_LOG_VALUE_INVALID: 'Un valor no es uno que su campo admita.',
    apiError_LIFE_ENTRY_LINK_NOT_FOUND: 'Esta nota ya no está vinculada al valor.',
    apiError_LIFE_ENTRY_LINK_LIMIT_REACHED: 'Un valor tiene como mucho 20 notas, y una entrada es nota de 20 valores como mucho.',
    apiError_LIFE_COUNTER_SOURCE_REQUIRED: 'Un contador cuenta las entradas de al menos una etiqueta, persona o grupo.',
    apiError_LIFE_COUNTER_COUNTED: 'Este periodo tiene entradas: el contador las cuenta solo.',
    apiError_LIFE_MOOD_RECORDED: 'Este periodo tiene entradas con estado de ánimo: el indicador de ánimo hace la media solo.',
    apiError_LIFE_REFLECTION_LIMIT_REACHED: 'El repaso de un día guarda como mucho 20 reflexiones.',
    apiError_LIFE_REFLECTION_NOT_FOUND: 'Esta reflexión ya no existe.',
    apiError_LIFE_FORMULA_INVALID: 'Esta fórmula no se puede calcular: revisa los indicadores y las funciones que nombra.',
    apiError_LIFE_FORMULA_LOOP: 'Esta fórmula se leería a sí misma a través de otra fórmula.',
    apiError_LIFE_FORMULA_CALCULATED: 'Un indicador calculado obtiene sus valores por sí mismo: cambia su fórmula o los indicadores que lee.',
    apiError_LIFE_METRIC_USED_IN_FORMULA: 'Un indicador calculado lee este: cambia primero su fórmula.',
    apiError_LIFE_LOG_FEED_INVALID: 'Un indicador alimentado por un registro cuenta los elementos de uno de tus registros, o suma uno de sus campos de número o importe.',
    apiError_LIFE_LOG_FED: 'Este periodo tiene elementos en el registro: el indicador los suma solo.',
    apiError_LIFE_LOG_FEEDS_METRIC: 'Un indicador se alimenta de este registro o campo: cambia primero ese indicador.',
    apiError_LIFE_METRIC_TARGET_INVALID: 'Una meta es un valor que el indicador acepta, en un indicador numérico donde un sentido es mejor.',
    apiError_LIFE_METRIC_HABIT_INVALID: 'Solo un indicador de sí o no diario o semanal puede ser un hábito.',
    apiError_LIFE_METRIC_PLAN_INVALID: 'El programa de la semana planifica un sí o no diario, o un número de días contado cada semana o con menos frecuencia.',
    apiError_LIFE_GOAL_NOT_FOUND: 'Este objetivo ya no existe.',
    apiError_LIFE_GOAL_INVALID: 'Este objetivo no se puede medir: revisa qué mide y su periodo.',
    apiError_LIFE_GOAL_LIMIT_REACHED: 'Has alcanzado el máximo de objetivos. Deja uno para fijar otro.',
    apiError_LIFE_DASHBOARD_NOT_FOUND: 'Este panel ya no existe.',
    apiError_LIFE_DASHBOARD_LIMIT_REACHED: 'Has alcanzado el máximo de paneles. Elimina uno para añadir otro.',
    apiError_LIFE_WIDGET_NOT_FOUND: 'Este widget ya no está en el panel.',
    apiError_LIFE_WIDGET_LIMIT_REACHED: 'Este panel tiene todos los widgets que puede. Quita uno para añadir otro.',
    apiError_LIFE_WIDGET_INVALID: 'Este widget no puede mostrar eso: revisa su métrica o registro, su gráfico y sus periodos.',
    apiError_LIFE_EVENT_NOT_FOUND: 'Esta entrada ya no está marcada como acontecimiento vital.',
    apiError_LIFE_EVENT_LIMIT_REACHED: 'Has marcado tantos acontecimientos vitales como puedes. Quita la marca de uno para añadir otro.',
    apiError_LIFE_OUTLOOK_LIMIT_REACHED: 'Has escrito tantas perspectivas del año como puedes. Vacía una antigua para escribir otra.',
  },
};
