import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'meaning-search',
  category: 'search-and-filters',
  title: 'Buscar por significado',
  summary: 'Encuentra entradas sobre una idea, aunque no usen tus palabras, con IA.',
  route: '/journal',
  related: ['search-entries', 'filters', 'saved-searches', 'ai-overview'],
  sections: [
    {
      heading: 'Buscar una idea',
      steps: [
        'En **Escritura** › **Diario**, pulsa **Significado** junto a la barra de búsqueda.',
        'Describe lo que buscas en **Buscar por significado o por idea...**, como `días en los que me sentí orgulloso de mi trabajo`.',
        'Pulsa `Intro` o **Buscar por significado**. Aparecen las entradas más cercanas, con cuántas entradas se leyeron.',
      ],
      paragraphs: [
        '**Palabras clave** te devuelve a la búsqueda habitual por palabras.',
      ],
    },
  ],
  tips: [
    'Los filtros se siguen aplicando, así que puedes buscar una idea dentro de una etiqueta, un estado de ánimo o una etapa de la vida.',
    'Una búsqueda guardada puede guardar una búsqueda por significado. Se vuelve a ejecutar cada vez que la muestras.',
  ],
  limits: [
    'La búsqueda por significado usa IA. **Significado** solo aparece mientras la IA está activada en el servidor y para el diario en el que estás.',
    'Con **Todos los diarios**, los diarios con la IA desactivada se dejan fuera, y el resultado lo indica.',
    'Solo se leen tus 100 entradas más recientes. El resultado indica cuándo se dejaron entradas fuera.',
    'En un diario compartido contigo, también se buscan las entradas de los otros miembros, pero solo con la clave de IA propia de Thoughty: con una clave de OpenRouter tuya, solo se buscan las tuyas.',
  ],
};

export default article;
