import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'recycle-bin',
  category: 'writing',
  title: 'Eliminar, deshacer y restaurar entradas',
  summary: 'Las entradas eliminadas esperan 30 días en la papelera, desde donde puedes recuperarlas.',
  route: '/recycle-bin',
  related: ['editing-and-history', 'diaries', 'the-menu', 'download-your-data', 'select-entries'],
  sections: [
    {
      heading: 'Eliminar una entrada',
      steps: [
        'En la entrada, pulsa **Más acciones** y luego **Eliminar**.',
        'Confirma con **Eliminar**. La entrada va a la papelera.',
        'Un mensaje ofrece **Deshacer** durante 10 segundos. Púlsalo para devolver la entrada a donde estaba.',
      ],
    },
    {
      heading: 'Restaurar desde la papelera',
      steps: [
        'Abre **Datos** › **Papelera**.',
        'Busca la entrada. Muestra cuándo se eliminó y cuántos días le quedan.',
        'Pulsa **Restaurar**. La entrada vuelve a su diario, con su historial y sus archivos.',
      ],
      paragraphs: [
        '**Restaurar todo** devuelve todas las entradas a la vez.',
      ],
      screenshot: {
        id: 'recycle-bin',
        alt: 'La papelera con una entrada eliminada, su fecha, su título y su texto, los días que quedan antes de que se borre, y los botones Restaurar y Eliminar para siempre.',
        caption: 'La papelera. Cada entrada dice a qué diario vuelve.',
      },
    },
    {
      heading: 'Eliminar todas las entradas a la vez',
      steps: [
        'En el diario, elige un diario en las pestañas, o **Todos los diarios** para todo.',
        'Abre **Datos** › **Importar/Exportar** y baja hasta la **Zona de peligro**.',
        'Pulsa **Eliminar todas las entradas** y luego **Sí, eliminarlo todo** para confirmar.',
      ],
      paragraphs: [
        'Todas las entradas de ese diario, o de todo tu diario, van a la papelera, donde **Restaurar todo** las recupera durante 30 días. En este caso no hay mensaje de **Deshacer**.',
      ],
    },
    {
      heading: 'Eliminar para siempre',
      paragraphs: [
        '**Eliminar para siempre** borra una entrada con su historial y sus archivos, después de que confirmes. **Vaciar la papelera** hace lo mismo con todas. No se puede deshacer.',
      ],
    },
  ],
  tips: [
    'Puedes eliminar muchas entradas a la vez: pulsa **Seleccionar** encima de la lista, márcalas y elimínalas.',
    'Si mientras tanto se eliminó el diario de la entrada, vuelve a tu diario predeterminado.',
  ],
  limits: [
    'Después de 30 días en la papelera, una entrada se borra para siempre.',
    'Las entradas de la papelera se ocultan en todas partes: la búsqueda, las estadísticas, los libros y las exportaciones las dejan fuera.',
  ],
};

export default article;
