import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'move-to-diary',
  category: 'diaries-and-tags',
  title: 'Mover una entrada a otro diario',
  summary: 'Pon una entrada en el diario al que pertenece, sola o con otras.',
  route: '/journal',
  related: ['diaries', 'editing-and-history', 'tags'],
  sections: [
    {
      heading: 'Mover una entrada',
      steps: [
        'En la entrada, pulsa **Más acciones** y luego **Mover a un diario…**.',
        'La ventana dice en qué diario está ahora la entrada. Elige el nuevo.',
        'Pulsa **Mover**.',
      ],
      paragraphs: [
        'Un mensaje dice adónde fue la entrada. También puedes cambiar el campo **Diario** mientras editas la entrada.',
      ],
      screenshot: {
        id: 'move-to-diary-dialog',
        alt: 'La ventana Mover a un diario con los otros diarios, Viajes y Huerto, y los botones Cancelar y Mover.',
        caption: 'Elige el diario y pulsa Mover.',
      },
    },
    {
      heading: 'Mover varias entradas',
      steps: [
        'Pulsa **Seleccionar** encima de la lista del diario y marca las entradas.',
        'En la barra que aparece, elige **Mover a un diario** y el diario.',
      ],
    },
  ],
  tips: [
    'Mover solo cambia el diario. El texto, la visibilidad, el historial, los archivos y los enlaces de la entrada se quedan como estaban.',
  ],
  limits: [
    'Con un solo diario no hay adónde mover, así que la acción no se muestra.',
  ],
};

export default article;
