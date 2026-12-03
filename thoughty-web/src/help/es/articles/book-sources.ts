import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'book-sources',
  category: 'books-and-memoir',
  title: 'Crear un libro con entradas elegidas, una persona o una búsqueda',
  summary: 'Crea un libro con las entradas que elijas, todo lo que escribiste sobre alguien o una búsqueda guardada.',
  route: '/journal',
  related: ['make-a-book', 'saved-searches', 'entries-about-someone', 'book-versions'],
  sections: [
    {
      heading: 'Con las entradas que elijas',
      steps: [
        'En el diario, pulsa **Seleccionar** encima de la lista y marca las entradas.',
        'Pulsa **Crear un libro** en la barra que aparece. El conversor de libros se abre con ellas.',
        'Quita lo que no encaje, o **Quitar todas**. Para añadir más, elígelas en el diario y vuelve a pulsar **Crear un libro**.',
      ],
    },
    {
      heading: 'Con una búsqueda guardada',
      steps: [
        'Guarda primero una búsqueda en el diario, con sus filtros y su diario.',
        'En el conversor de libros, pon **Entradas de** en **Una búsqueda guardada** y elígela.',
      ],
      paragraphs: [
        'El libro toma lo que encuentra la búsqueda en el momento de crearlo, así que una versión posterior añade lo que hayas escrito desde entonces.',
      ],
    },
    {
      heading: 'Sobre alguien a quien mencionas',
      steps: [
        'En el diario, haz clic en una mención para abrir la vista de la persona.',
        'Pulsa **Crear un libro**.',
      ],
      paragraphs: [
        'El libro reúne todas las entradas que la mencionan, en todos tus diarios, mediante una búsqueda guardada con su nombre. Se abre con su nombre como título, capítulos por año y una dedicatoria para esa persona, y puedes cambiarlo todo.',
      ],
    },
  ],
  tips: [
    'En la página Memorias, **Convertir mis memorias en un libro** abre el conversor en tu diario de memorias, con un capítulo por cada capítulo de tu vida.',
  ],
  limits: [
    'Un libro puede reunir hasta 500 entradas elegidas.',
    'Una búsqueda por significado guardada no puede crear un libro, ya que sus resultados cambian de una vez a otra.',
    'Eliminar una búsqueda guardada también elimina las versiones del libro guardadas a partir de ella.',
  ],
};

export default article;
