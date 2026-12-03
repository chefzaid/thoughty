import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-readings',
  category: 'ai',
  title: 'Las lecturas de la IA en tus estadísticas',
  summary: 'Lo que te dicen Tono y estado de ánimo, Temas tratados y Tendencias de escritura, lo que envían, y las Conexiones que no necesitan IA.',
  route: '/stats',
  related: ['stats-overview', 'moods', 'ai-overview', 'diary-ai-choice', 'records-and-habits'],
  sections: [
    {
      heading: 'Tono y estado de ánimo, y temas',
      paragraphs: [
        'Al final de **Análisis** › **Estadísticas**, dos lecturas aparecen solas cada vez que se abre la página mientras la IA está disponible, para el diario elegido arriba o para **Todos los diarios**.',
        'Leen tus 40 entradas más recientes del diario que se muestra. Aquí el estado de ánimo es la lectura que hace la IA de tus palabras, aparte de los estados de ánimo que anotas tú (**Estados de ánimo anotados**, que no necesita IA).',
      ],
      steps: [
        '**Tono y estado de ánimo**: el **Estado de ánimo dominante** y el **Tono dominante** de tus entradas recientes, una frase que los resume, la **Mezcla de estados de ánimo** y la **Mezcla de tonos** que hay detrás, y cuántas entradas se leyeron.',
        '**Temas tratados**: los temas que vuelven una y otra vez en tus entradas recientes, agrupados, con cuántas entradas se leyeron.',
      ],
      screenshot: {
        id: 'stats-ai-readings',
        alt: 'La tarjeta Tono y estado de ánimo con Satisfacción como estado de ánimo dominante y Reflexivo como tono dominante, una frase sobre ellos y su mezcla en barras, encima de la tarjeta Temas tratados, que muestra El huerto, Paseos, Planes de viaje y Trabajo, cada uno con cuántas de las 5 entradas analizadas.',
        caption: 'Lo que leyó la IA en tus 40 entradas más recientes.',
      },
    },
    {
      heading: 'Tendencias de escritura',
      steps: [
        'En **Tendencias de escritura**, elige un periodo con **Desde** y **Hasta**.',
        'Pulsa **Analizar**. Llega un resumen breve con algunas tendencias, cada una con una puntuación y en qué se basa, y las entradas y palabras contadas.',
      ],
      paragraphs: [
        'Esta nunca envía tus entradas: Thoughty cuenta las palabras y los temas en el servidor, y la IA solo recibe esas cifras.',
      ],
    },
    {
      heading: 'Conexiones, sin IA',
      paragraphs: [
        '**Conexiones** muestra las **Entradas relacionadas** y la **Red de etiquetas**: las entradas y las etiquetas que aparecen juntas más a menudo, a partir de las etiquetas que comparten. Lo calcula el propio Thoughty, y funciona con la IA desactivada.',
      ],
    },
  ],
  tips: [
    'Elige un diario arriba en Estadísticas para leer solo esa parte de tu vida.',
  ],
  limits: [
    'Las lecturas no son clínicas: reflejan patrones de tu escritura, no quién eres, y no dan ningún diagnóstico.',
    'Los diarios cuya **IA** está **Desactivada**, en **Preguntar cada vez** o en **Solo mi propio modelo** se dejan fuera, y las lecturas lo indican. Las entradas bloqueadas y las cápsulas del tiempo selladas nunca se leen.',
    'Las lecturas no se muestran mientras la IA está desactivada en tu servidor o para tu cuenta. Con el modo tranquilo activado, se quedan.',
  ],
};

export default article;
