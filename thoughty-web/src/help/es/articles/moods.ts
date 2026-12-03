import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'moods',
  category: 'stats-and-moods',
  title: 'Anotar tus estados de ánimo y verlos a lo largo del tiempo',
  summary: 'Da a tus entradas un estado de ánimo y emociones, y ve tu estado de ánimo mes a mes y las etiquetas de los días buenos y de los días bajos.',
  route: '/stats',
  related: ['composer', 'stats-overview', 'filters', 'comfort-reads'],
  sections: [
    {
      heading: 'Anotar un estado de ánimo',
      steps: [
        'En el editor, elige un estado de ánimo en **Estado de ánimo (opcional)**, de **Muy bajo** a **Muy bueno**.',
        'Si quieres, nombra algunas emociones en **Emociones (opcional)**: elígelas de la lista o escribe las tuyas.',
        'Guarda la entrada. Puedes cambiar su estado de ánimo más tarde en el editor.',
      ],
    },
    {
      heading: 'Ver tus estados de ánimo',
      paragraphs: [
        'Abre **Análisis** › **Estadísticas** y baja hasta **Estados de ánimo anotados**. Muestra tu **Estado de ánimo medio**, cuántas **Entradas con estado de ánimo** tienes, tu **Estado de ánimo a lo largo del tiempo** mes a mes, tu **Estado de ánimo por día de la semana** y las **Emociones más frecuentes**.',
        'Debajo, **Etiquetas y estados de ánimo** muestra las etiquetas de la mayoría de tus días buenos y de la mayoría de tus días bajos. Haz clic en una etiqueta para ver sus entradas.',
      ],
      screenshot: {
        id: 'stats-moods',
        alt: 'La tarjeta Estados de ánimo anotados: un estado de ánimo medio Bueno, una línea con el estado de ánimo medio de cada mes durante un año, la media de cada día de la semana y las emociones nombradas más a menudo.',
        caption: 'Un año de estados de ánimo, a partir de lo que elegiste en cada entrada.',
      },
    },
  ],
  tips: [
    'En el diario, **Filtrar por estado de ánimo** muestra solo las entradas con un estado de ánimo dado, como **Bajo o muy bajo**.',
    'El resumen del año dibuja el estado de ánimo de tu año a partir de los estados de ánimo que anotaste.',
  ],
  limits: [
    'Los estados de ánimo solo salen de lo que eliges. Ninguna IA los lee, y las entradas sin estado de ánimo se dejan fuera.',
    'Una etiqueta que está en una sola entrada se deja fuera de **Etiquetas y estados de ánimo**, porque una sola entrada dice poco.',
  ],
};

export default article;
