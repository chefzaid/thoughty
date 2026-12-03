import type { Language } from './translations';
import type { ApiErrorTranslationKey } from './translations.apiErrors';

/** The API error codes of Life tracking (Life ERP, ADR 0029): areas, sub-areas, metrics and their values. */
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
  },
};
