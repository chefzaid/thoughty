import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'search-entries',
  category: 'search-and-filters',
  title: 'Buscar en tus entradas',
  summary: 'Encuentra entradas por las palabras de su título, su texto o sus etiquetas, con frases exactas, palabras excluidas y OR.',
  route: '/journal',
  related: ['filters', 'saved-searches', 'meaning-search', 'tags'],
  sections: [
    {
      heading: 'Buscar por palabras',
      steps: [
        'Abre **Escritura** › **Diario**. La barra de búsqueda está encima de tus entradas.',
        'Escribe una palabra en **Buscar en el contenido...**. La lista muestra las entradas que coinciden mientras escribes, con las palabras encontradas marcadas en amarillo.',
        'Elige el orden: **Más relevantes** pone primero las entradas más cercanas, **Más recientes primero** las ordena por fecha.',
      ],
      paragraphs: [
        'La búsqueda mira en los títulos, los textos y las etiquetas, en el diario en el que estás o en **Todos los diarios**.',
      ],
      screenshot: {
        id: 'journal-search',
        alt: 'La barra de búsqueda con la palabra huerto escrita, la línea de ayuda debajo, los botones Más relevantes y Más recientes primero, y la primera entrada encontrada con huerto marcado en amarillo.',
        caption: 'Una búsqueda de una palabra. La línea de ayuda debajo de la barra aparece mientras buscas.',
      },
    },
    {
      heading: 'Buscar con más precisión',
      paragraphs: [
        'La búsqueda entiende inglés, francés y español. Encuentra otras formas de una palabra (`paseo` también encuentra `paseos`), ignora los acentos y completa la última palabra que escribes.',
      ],
      steps: [
        'Pon las palabras entre comillas para encontrarlas juntas: `"puente viejo"`.',
        'Pon un signo menos delante de una palabra para dejar fuera las entradas que la tienen: `huerto -tomates`.',
        'Escribe `OR` entre dos palabras para encontrar las entradas que tienen una u otra: `playa OR lago`.',
      ],
    },
  ],
  tips: [
    'Combina una búsqueda con los filtros de al lado, como una etiqueta, un estado de ánimo o una etapa de tu vida.',
    'Busca una idea en vez de una palabra con **Significado**, cuando la IA está activada.',
  ],
  limits: [
    'Las entradas de la papelera y las cápsulas del tiempo selladas nunca se encuentran.',
    'La búsqueda sigue siendo rápida en diarios muy grandes. Mira en tus propias entradas y en las de los diarios compartidos contigo, y cada una muestra quién la escribió.',
  ],
};

export default article;
