import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'read-like-a-book',
  category: 'highlights-and-memories',
  title: 'Leer como un libro, o elegir una entrada al azar',
  summary: 'Relee tus entradas página a página, desde la más antigua, o deja que Thoughty elija una por ti.',
  route: '/journal',
  related: ['filters', 'calendar-view', 'highlights', 'on-this-day', 'print-entries'],
  sections: [
    {
      heading: 'Leer como un libro',
      steps: [
        'En el diario, pon los filtros que quieras: una etiqueta, un mes, una etapa de la vida, o ninguno para leerlo todo.',
        'Pulsa **Leer** en las herramientas del diario. El lector se abre en la más antigua de las entradas que muestra el diario.',
        'Pasa las páginas con **Anterior** y **Siguiente**, o con las flechas izquierda y derecha.',
        'Pulsa **Cerrar** o `Esc` para volver al diario.',
      ],
      screenshot: {
        id: 'entry-reader',
        alt: 'El lector con una entrada, Carta a mi yo del futuro, con su fecha y su hora, su título y su texto en una letra grande de libro, y los botones Anterior y Siguiente debajo.',
        caption: 'El lector muestra el día, el título y el texto, nada más.',
      },
    },
    {
      heading: 'Elegir una entrada al azar',
      paragraphs: [
        '**Entrada al azar** elige una de las entradas que muestra el diario y abre la lista a su alrededor, con esa entrada resaltada. Tus filtros se quedan como estaban. El botón pasa a decir **Otra**.',
      ],
    },
  ],
  tips: [
    'En el calendario, **Leer este mes** lee el mes que se muestra.',
    'La dirección guarda la entrada que estás leyendo, así que un marcador te devuelve a la misma página.',
    'Imprimir mientras lees imprime la entrada que estás leyendo.',
    'En un diario compartido, o en **Todos los diarios**, el lector y **Entrada al azar** incluyen las entradas de los otros miembros, y el lector muestra quién escribió cada una.',
  ],
  limits: [
    'El lector no tiene botones de edición, etiquetas ni cifras: es solo para leer.',
    'Las cápsulas del tiempo selladas nunca se leen ni se eligen.',
  ],
};

export default article;
