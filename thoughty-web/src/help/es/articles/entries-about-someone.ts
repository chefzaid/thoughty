import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'entries-about-someone',
  category: 'search-and-filters',
  title: 'Encontrar las entradas sobre alguien',
  summary: 'Menciona a personas con @ y su nombre, y luego ve en un solo lugar todas las entradas sobre ellas.',
  route: '/people',
  related: ['filters', 'highlights', 'search-entries', 'book-sources'],
  sections: [
    {
      heading: 'Mencionar a alguien',
      steps: [
        'En una entrada, escribe `@` y el principio de un nombre. Thoughty muestra las personas que ya mencionas, primero las más mencionadas.',
        'Elige una con las flechas e `Intro`, o sigue escribiendo un nombre nuevo, como `@Marta`.',
        'Guarda la entrada. Cualquier persona nueva que mencione se añade a tus personas.',
      ],
    },
    {
      heading: 'Ver todas las entradas sobre ella',
      steps: [
        'En el diario, haz clic en una mención para abrir la vista de la persona: todas las entradas que la mencionan, en todos tus diarios.',
        'O elígela en el menú **Persona** de los filtros, para combinarla con una etiqueta, un estado de ánimo o una fecha.',
        '**Mostrar todas las entradas** te devuelve a todo tu diario.',
      ],
      paragraphs: [
        '**Social** › **Personas** muestra a todas las personas que mencionas, cuántas entradas las mencionan y cuándo lo hiciste por última vez. Allí puedes cambiarles el nombre, guardar notas, añadir su cumpleaños y ver con qué frecuencia las mencionas mes a mes.',
      ],
    },
  ],
  tips: [
    '`@marta` y `@Marta` son la misma persona.',
    'Escribe `\\@nombre` para que una @ se quede como texto normal.',
  ],
  limits: [
    'Las personas son notas privadas tuyas. Nunca se vinculan a la cuenta de nadie, y en el feed público una mención es solo texto.',
    'Puedes tener hasta 1000 personas.',
  ],
};

export default article;
