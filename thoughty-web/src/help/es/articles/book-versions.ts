import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'book-versions',
  category: 'books-and-memoir',
  title: 'Guardar versiones de un libro y compartir una',
  summary: 'Guarda un libro tal como está hoy, añade versiones nuevas a medida que escribes y comparte una en privado con un enlace.',
  route: '/import-export?section=book',
  related: ['make-a-book', 'book-sources', 'book-preview'],
  sections: [
    {
      heading: 'Guardar versiones',
      steps: [
        'Prepara el libro y pulsa **Guardar la primera versión**.',
        'Más adelante, con el mismo diario o la misma búsqueda guardada, pulsa **Crear una versión nueva**. Toma las entradas tal como están en ese momento.',
      ],
      paragraphs: [
        'El **Historial de versiones** muestra cada versión con su formato, su fecha, sus capítulos y sus entradas, lo que añade a la anterior y de dónde salieron sus entradas.',
      ],
      screenshot: {
        id: 'book-versions',
        alt: 'El Historial de versiones con la versión 2 de Un año en el huerto, que añade 1 entrada nueva y un capítulo nuevo llamado cosecha, y la versión 1 debajo, cada una con un botón de candado y un botón de descarga.',
        caption: 'Dos versiones del mismo libro, la más reciente primero.',
      },
    },
    {
      heading: 'Descargar o compartir una versión',
      steps: [
        'Pulsa el botón de descarga de una versión para volver a obtener su archivo, exactamente como se creó.',
        'Pulsa el candado para compartirla en privado: obtienes un enlace que permite a alguien descargar esa versión sin cuenta, hasta que caduque, se agoten sus visitas o lo revoques.',
      ],
    },
  ],
  tips: [
    'En un libro de entradas elegidas, **Usar estas entradas** en una versión vuelve a cargar sus entradas en el conversor, listas para la siguiente versión.',
  ],
  limits: [
    'Cada diario, todos los diarios y cada búsqueda guardada tienen su propio historial. Eliminar el diario o la búsqueda guardada también elimina sus versiones.',
    'Eliminar una versión anula sus enlaces para compartir.',
  ],
};

export default article;
