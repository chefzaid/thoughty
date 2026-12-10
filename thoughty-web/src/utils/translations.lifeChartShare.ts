import type { Language } from './translations';

/** Life tracking: a trend chart shared as a picture, like the entry's image card (ADR 0029 › Scores and charts). */
export type LifeChartShareTranslationKey =
  | 'lifeChartShareNamed'
  | 'lifeChartImageAlt'
  | 'lifeChartShareNote'
  | 'lifeChartShowMark';

export const lifeChartShareTranslations: Record<Language, Record<LifeChartShareTranslationKey, string>> = {
  en: {
    lifeChartShareNamed: 'Share {title} as an image',
    lifeChartImageAlt: 'Picture of the chart {title}',
    lifeChartShareNote: 'The picture shows your values. It stays on this device until you download, copy or share it.',
    lifeChartShowMark: 'Show the Thoughty mark',
  },
  fr: {
    lifeChartShareNamed: 'Partager {title} en image',
    lifeChartImageAlt: 'Image du graphique {title}',
    lifeChartShareNote: 'L’image montre vos valeurs. Elle reste sur cet appareil tant que vous ne la téléchargez, copiez ou partagez pas.',
    lifeChartShowMark: 'Afficher la marque Thoughty',
  },
  es: {
    lifeChartShareNamed: 'Compartir {title} como imagen',
    lifeChartImageAlt: 'Imagen del gráfico {title}',
    lifeChartShareNote: 'La imagen muestra tus valores. Se queda en este dispositivo hasta que la descargues, la copies o la compartas.',
    lifeChartShowMark: 'Mostrar la marca Thoughty',
  },
};
