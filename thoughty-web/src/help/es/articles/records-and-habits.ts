import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'records-and-habits',
  category: 'stats-and-moods',
  title: 'Cuándo escribes, tus récords y tus palabras',
  summary: 'Las horas y los días en que más escribes, tu entrada y tu racha más largas, y las palabras que más usas este mes.',
  route: '/stats',
  related: ['stats-overview', 'moods', 'search-entries'],
  sections: [
    {
      heading: 'Cuándo escribes',
      paragraphs: [
        'En **Análisis** › **Estadísticas**, **Cuándo escribes** muestra las horas del día y los días de la semana en que más escribes, con una frase que los nombra. Una entrada cuenta en su hora del día, o cuando la guardaste si no tiene hora.',
      ],
    },
    {
      heading: 'Récords personales',
      paragraphs: [
        '**Récords personales** reúne los hitos de tu diario: tu **Entrada más larga**, tu **Día con más actividad**, tu **Racha más larga** de días seguidos, tu **Hora más temprana** y tu **Hora más tardía**, y **Donde todo empezó**, tu primera entrada. Haz clic en cualquiera para abrir la entrada o el día.',
      ],
      screenshot: {
        id: 'stats-records',
        alt: 'La tarjeta Récords personales con seis recuadros: la entrada más larga, el día con más actividad, la racha más larga de días seguidos, la hora más temprana y la más tardía, y donde todo empezó, cada uno con un enlace a su entrada o a su día.',
        caption: 'Cada récord enlaza con la entrada o el día que lo marcó.',
      },
    },
    {
      heading: 'Las palabras que más usas',
      paragraphs: [
        '**Las palabras que más usas** ordena las diez palabras que más usaste este mes, sin las palabras comunes del inglés, del francés y del español. Haz clic en una palabra para buscarla en tu diario.',
      ],
    },
  ],
  tips: [
    'Las tres siguen el diario que eliges arriba en Estadísticas.',
  ],
  limits: [
    'Las entradas importadas sin hora del día se dejan fuera de **Cuándo escribes**, porque se guardaron cuando las importaste. Una nota dice cuántas.',
    'El modo tranquilo conserva las horas y tu primera entrada, y oculta las cifras.',
  ],
};

export default article;
