import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'get-inspired',
  category: 'ai',
  title: 'Recibir una pregunta sobre la que escribir',
  summary: 'Cuando la página está en blanco, pide a la IA una pregunta para reflexionar, sacada de las etiquetas que usas.',
  route: '/journal',
  related: ['first-entry', 'composer', 'ai-overview', 'auto-tag'],
  sections: [
    {
      heading: 'Pedir una pregunta',
      steps: [
        'En el editor, pulsa **Inspírate**.',
        'Aparece una pregunta en **Una pregunta para ti**.',
        'Pulsa **Escribir sobre esto** para añadirla a tu entrada, o las flechas junto al título para **Hacer otra pregunta**.',
      ],
      screenshot: {
        id: 'get-inspired-question',
        alt: 'El editor con los botones Reformular, Sacar una tarjeta, Inspírate y Etiquetar automáticamente, y un panel titulado Una pregunta para ti que pregunta qué pequeña cosa hizo que la mañana fuera tan tranquila, con un botón Escribir sobre esto.',
        caption: 'Una pregunta de Inspírate, sobre el editor.',
      },
    },
    {
      heading: 'Lo que lee',
      paragraphs: [
        'La pregunta se construye a partir de los nombres de tus etiquetas y de cuántas veces las usaste en tus 200 entradas más recientes. No se envía el texto de ninguna entrada.',
      ],
    },
  ],
  tips: [
    '**Sacar una tarjeta**, a su lado, te da una propuesta de escritura de un mazo, sin IA.',
  ],
  limits: [
    'Necesita algunas entradas con etiquetas de las que partir.',
    '**Inspírate** no se ofrece en un diario cuya **IA** está **Desactivada** o en **Preguntar cada vez**. En un diario con **Solo mi propio modelo**, tu propio modelo escribe la pregunta a partir de las etiquetas de ese diario.',
  ],
};

export default article;
