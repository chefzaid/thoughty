import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'print-entries',
  category: 'books-and-memoir',
  title: 'Imprimir una entrada o un día',
  summary: 'Imprime una entrada o un día entero en páginas blancas y limpias, o guárdalos como PDF.',
  route: '/journal',
  related: ['make-a-book', 'read-like-a-book', 'year-in-review'],
  sections: [
    {
      heading: 'Imprimir',
      steps: [
        'En una entrada, abre **Más acciones** y elige **Imprimir**. Para un día entero, pulsa la impresora junto a la fecha del día en la lista (**Imprimir este día**).',
        'En **Imprimir también**, deja marcados o desmarca **Estado de ánimo y emociones** y **Etiquetas**.',
        'Pulsa **Imprimir**. Se abre la ventana de impresión de tu navegador, donde también puedes guardar un PDF.',
      ],
      screenshot: {
        id: 'print-dialog',
        alt: 'La ventana Imprimir esta entrada para Un comienzo tranquilo, con Estado de ánimo y emociones y Etiquetas marcados en Imprimir también, y los botones Cancelar e Imprimir.',
        caption: 'Elige lo que se imprime con la entrada.',
      },
    },
  ],
  tips: [
    'Las páginas muestran la fecha, el título, el texto y las imágenes con la fuente de tus entradas, en negro sobre blanco sea cual sea tu tema. Los demás archivos se imprimen como una línea con su nombre.',
  ],
  limits: [
    'Las cápsulas del tiempo selladas nunca se imprimen.',
    'La impresión se hace en tu navegador; a Thoughty no se envía nada más que la petición de las imágenes.',
  ],
};

export default article;
