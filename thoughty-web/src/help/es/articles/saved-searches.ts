import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'saved-searches',
  category: 'search-and-filters',
  title: 'Guardar una búsqueda',
  summary: 'Guarda una búsqueda, sus filtros y su diario con un nombre, y vuelve a mostrarlos con un clic.',
  route: '/journal',
  related: ['filters', 'search-entries', 'calendar-view', 'book-sources'],
  sections: [
    {
      heading: 'Guardar la búsqueda actual',
      steps: [
        'En el diario, prepara la búsqueda, los filtros y el diario que quieras, como tus favoritas con la etiqueta «familia» en el diario Personal.',
        'Pulsa **Búsquedas guardadas** en las herramientas del diario.',
        'Escribe un **Nombre** y pulsa **Guardar los filtros actuales**. La línea de debajo del nombre dice lo que se va a guardar.',
      ],
      screenshot: {
        id: 'saved-searches-dialog',
        alt: 'La ventana Búsquedas guardadas con Diario del huerto, Buenos días al aire libre y Días difíciles, cada una con lo que muestra y un botón de lápiz y otro de papelera, y debajo el campo Nombre y el botón Guardar los filtros actuales.',
        caption: 'Tres búsquedas guardadas. Cada línea dice el diario y los filtros que guarda.',
      },
    },
    {
      heading: 'Mostrar, renombrar o eliminar una',
      steps: [
        'Pulsa **Búsquedas guardadas** y luego el nombre de una búsqueda. El diario la muestra, y el botón pasa a nombrarla.',
        'Pulsa el lápiz para renombrarla y luego **Guardar el nombre**.',
        'Pulsa la papelera para eliminarla, después de confirmar.',
      ],
      paragraphs: [
        'La dirección del diario nombra la búsqueda que se muestra, así que puedes guardarla en marcadores o abrirla en otro dispositivo. En cuanto cambias un filtro, el diario deja de mostrar la búsqueda guardada; la búsqueda en sí se conserva.',
      ],
    },
  ],
  tips: [
    'Una búsqueda guardada también puede guardar una etapa de la vida y una persona.',
    'El conversor de libros puede hacer un libro a partir de una búsqueda guardada.',
  ],
  limits: [
    'Puedes guardar hasta 50 búsquedas.',
    'Eliminar una búsqueda guardada también elimina las versiones de libro guardadas a partir de ella. La confirmación dice cuántas, para que puedas descargarlas antes.',
  ],
};

export default article;
