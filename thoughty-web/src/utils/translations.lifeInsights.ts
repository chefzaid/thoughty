import type { Language } from './translations';

/**
 * Life tracking slice 15 (ADR 0029 › Correlations): insights in plain language on the correlations page, without AI:
 * a latest value far from the usual, a run getting better or worse, and what a strong link means in numbers.
 */
export type LifeInsightsTranslationKey =
  | 'lifeInsightsTitle'
  | 'lifeInsightsNone'
  | 'lifeInsightSplit_month'
  | 'lifeInsightSplit_quarter'
  | 'lifeInsightSplit_year'
  | 'lifeInsightUnusualHigh'
  | 'lifeInsightUnusualLow'
  | 'lifeInsightRising_month_one'
  | 'lifeInsightRising_month_other'
  | 'lifeInsightRising_quarter_one'
  | 'lifeInsightRising_quarter_other'
  | 'lifeInsightRising_year_one'
  | 'lifeInsightRising_year_other'
  | 'lifeInsightFalling_month_one'
  | 'lifeInsightFalling_month_other'
  | 'lifeInsightFalling_quarter_one'
  | 'lifeInsightFalling_quarter_other'
  | 'lifeInsightFalling_year_one'
  | 'lifeInsightFalling_year_other'
  | 'lifeInsightTone_better'
  | 'lifeInsightTone_worse';

export const lifeInsightsTranslations: Record<Language, Record<LifeInsightsTranslationKey, string>> = {
  en: {
    lifeInsightsTitle: 'Insights',
    lifeInsightsNone: 'Nothing stands out right now. Insights show when a latest value is far from the usual, when something rises or falls three periods in a row, or when two things move together clearly.',
    lifeInsightSplit_month: 'In months when {x} was above {threshold}, {y} averaged {above}; in the other months, {below}.',
    lifeInsightSplit_quarter: 'In quarters when {x} was above {threshold}, {y} averaged {above}; in the other quarters, {below}.',
    lifeInsightSplit_year: 'In years when {x} was above {threshold}, {y} averaged {above}; in the other years, {below}.',
    lifeInsightUnusualHigh: '{period}: {name} was unusually high, {value} against {average} on average before.',
    lifeInsightUnusualLow: '{period}: {name} was unusually low, {value} against {average} on average before.',
    lifeInsightRising_month_one: '{name} has risen {count} month in a row, from {from} to {to}.',
    lifeInsightRising_month_other: '{name} has risen {count} months in a row, from {from} to {to}.',
    lifeInsightRising_quarter_one: '{name} has risen {count} quarter in a row, from {from} to {to}.',
    lifeInsightRising_quarter_other: '{name} has risen {count} quarters in a row, from {from} to {to}.',
    lifeInsightRising_year_one: '{name} has risen {count} year in a row, from {from} to {to}.',
    lifeInsightRising_year_other: '{name} has risen {count} years in a row, from {from} to {to}.',
    lifeInsightFalling_month_one: '{name} has fallen {count} month in a row, from {from} to {to}.',
    lifeInsightFalling_month_other: '{name} has fallen {count} months in a row, from {from} to {to}.',
    lifeInsightFalling_quarter_one: '{name} has fallen {count} quarter in a row, from {from} to {to}.',
    lifeInsightFalling_quarter_other: '{name} has fallen {count} quarters in a row, from {from} to {to}.',
    lifeInsightFalling_year_one: '{name} has fallen {count} year in a row, from {from} to {to}.',
    lifeInsightFalling_year_other: '{name} has fallen {count} years in a row, from {from} to {to}.',
    lifeInsightTone_better: 'Good news',
    lifeInsightTone_worse: 'Worth a look',
  },
  fr: {
    lifeInsightsTitle: 'À retenir',
    lifeInsightsNone: 'Rien ne ressort pour l’instant. Des points à retenir apparaissent quand une dernière valeur s’éloigne de l’habitude, quand quelque chose monte ou baisse trois périodes de suite, ou quand deux choses évoluent nettement ensemble.',
    lifeInsightSplit_month: 'Les mois où {x} dépassait {threshold}, {y} était en moyenne de {above} ; les autres mois, de {below}.',
    lifeInsightSplit_quarter: 'Les trimestres où {x} dépassait {threshold}, {y} était en moyenne de {above} ; les autres trimestres, de {below}.',
    lifeInsightSplit_year: 'Les années où {x} dépassait {threshold}, {y} était en moyenne de {above} ; les autres années, de {below}.',
    lifeInsightUnusualHigh: '{period} : {name} a été inhabituellement haut, {value} contre {average} en moyenne avant.',
    lifeInsightUnusualLow: '{period} : {name} a été inhabituellement bas, {value} contre {average} en moyenne avant.',
    lifeInsightRising_month_one: '{name} a monté {count} mois de suite, de {from} à {to}.',
    lifeInsightRising_month_other: '{name} a monté {count} mois de suite, de {from} à {to}.',
    lifeInsightRising_quarter_one: '{name} a monté {count} trimestre de suite, de {from} à {to}.',
    lifeInsightRising_quarter_other: '{name} a monté {count} trimestres de suite, de {from} à {to}.',
    lifeInsightRising_year_one: '{name} a monté {count} an de suite, de {from} à {to}.',
    lifeInsightRising_year_other: '{name} a monté {count} ans de suite, de {from} à {to}.',
    lifeInsightFalling_month_one: '{name} a baissé {count} mois de suite, de {from} à {to}.',
    lifeInsightFalling_month_other: '{name} a baissé {count} mois de suite, de {from} à {to}.',
    lifeInsightFalling_quarter_one: '{name} a baissé {count} trimestre de suite, de {from} à {to}.',
    lifeInsightFalling_quarter_other: '{name} a baissé {count} trimestres de suite, de {from} à {to}.',
    lifeInsightFalling_year_one: '{name} a baissé {count} an de suite, de {from} à {to}.',
    lifeInsightFalling_year_other: '{name} a baissé {count} ans de suite, de {from} à {to}.',
    lifeInsightTone_better: 'Bonne nouvelle',
    lifeInsightTone_worse: 'À surveiller',
  },
  es: {
    lifeInsightsTitle: 'Lo que destaca',
    lifeInsightsNone: 'Ahora mismo no destaca nada. Aparecen avisos cuando un último valor se aleja de lo habitual, cuando algo sube o baja tres periodos seguidos, o cuando dos cosas cambian claramente a la vez.',
    lifeInsightSplit_month: 'En los meses en que {x} superó {threshold}, {y} tuvo una media de {above}; en los demás meses, de {below}.',
    lifeInsightSplit_quarter: 'En los trimestres en que {x} superó {threshold}, {y} tuvo una media de {above}; en los demás trimestres, de {below}.',
    lifeInsightSplit_year: 'En los años en que {x} superó {threshold}, {y} tuvo una media de {above}; en los demás años, de {below}.',
    lifeInsightUnusualHigh: '{period}: {name} estuvo inusualmente alto, {value} frente a {average} de media antes.',
    lifeInsightUnusualLow: '{period}: {name} estuvo inusualmente bajo, {value} frente a {average} de media antes.',
    lifeInsightRising_month_one: '{name} ha subido {count} mes seguido, de {from} a {to}.',
    lifeInsightRising_month_other: '{name} ha subido {count} meses seguidos, de {from} a {to}.',
    lifeInsightRising_quarter_one: '{name} ha subido {count} trimestre seguido, de {from} a {to}.',
    lifeInsightRising_quarter_other: '{name} ha subido {count} trimestres seguidos, de {from} a {to}.',
    lifeInsightRising_year_one: '{name} ha subido {count} año seguido, de {from} a {to}.',
    lifeInsightRising_year_other: '{name} ha subido {count} años seguidos, de {from} a {to}.',
    lifeInsightFalling_month_one: '{name} ha bajado {count} mes seguido, de {from} a {to}.',
    lifeInsightFalling_month_other: '{name} ha bajado {count} meses seguidos, de {from} a {to}.',
    lifeInsightFalling_quarter_one: '{name} ha bajado {count} trimestre seguido, de {from} a {to}.',
    lifeInsightFalling_quarter_other: '{name} ha bajado {count} trimestres seguidos, de {from} a {to}.',
    lifeInsightFalling_year_one: '{name} ha bajado {count} año seguido, de {from} a {to}.',
    lifeInsightFalling_year_other: '{name} ha bajado {count} años seguidos, de {from} a {to}.',
    lifeInsightTone_better: 'Buena noticia',
    lifeInsightTone_worse: 'Conviene mirarlo',
  },
};
