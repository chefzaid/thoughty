import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'link-entries',
  category: 'writing',
  title: 'Enlazar entradas y responder a tu yo del pasado',
  summary: 'Enlaza una entrada con otra por su fecha, ve qué enlaza a ella, responde a una entrada antigua o empieza una nueva a partir de ella.',
  route: '/journal',
  related: ['composer', 'markdown', 'entry-actions', 'shared-diaries', 'templates', 'open-tasks'],
  sections: [
    {
      heading: 'Enlazar a otra entrada',
      paragraphs: [
        'Escribe el día entre dobles corchetes: `[[2026-05-12]]` enlaza a las entradas de ese día, y `[[2026-05-12#2]]` a su segunda entrada. En el diario, el enlace abre esa entrada, y **Volver a la entrada de origen** te trae de vuelta.',
        'Las entradas del mismo día están numeradas: primero las que no tienen hora, en el orden en que las arrastras (**Arrastrar para reordenar**), y luego las que tienen hora, por hora. El número junto a la fecha de una entrada es el que sirve para enlazarla, y añadir o cambiar una hora nunca lo cambia, así que tus enlaces siguen funcionando.',
      ],
    },
    {
      heading: 'Ver qué enlaza aquí',
      paragraphs: [
        'Una entrada a la que enlazan otras las muestra en **Enlaces entrantes**, con cuántas son. Cada una abre la entrada que enlaza aquí. La lista sigue tus cambios al momento: enlaza a una entrada y aparece ahí en cuanto guardas.',
      ],
    },
    {
      heading: 'Responder a tu yo del pasado',
      steps: [
        'En una entrada de un día anterior, pulsa **Escribir una respuesta** (la flecha curva junto a **Editar**).',
        'El editor se abre con la primera frase de la entrada como cita y un enlace a ella, y después una línea vacía donde escribes.',
        'Escribe tu respuesta y pulsa **Guardar**. Lleva la fecha de hoy, y la entrada antigua la muestra ahora en **Enlaces entrantes**.',
      ],
      screenshot: {
        id: 'entry-reply',
        alt: 'El editor con una respuesta: la cita «Demasiadas reuniones y poco aire.» de la entrada del 8 de mayo, su enlace [[2026-05-08#1]] y la respuesta escrita debajo.',
        caption: 'Una respuesta cita la entrada antigua y enlaza con ella.',
      },
      paragraphs: [
        'Una respuesta a una entrada privada es siempre privada, sea cual sea la visibilidad predeterminada del diario. No lleva etiquetas, así que añade una antes de guardar.',
      ],
    },
    {
      heading: 'Empezar una entrada nueva a partir de una antigua',
      steps: [
        'En la entrada, abre **Más acciones** y elige **Usar como punto de partida**.',
        'El editor se llena con una copia nueva de su texto, sus etiquetas y su formato, con todas las tareas sin marcar, lista para el plan de esta semana o la lista de la maleta.',
      ],
      paragraphs: [
        'La copia deja atrás el título, la fecha, la hora, el estado de ánimo, las emociones y los archivos, y empieza con la visibilidad predeterminada del diario. La entrada antigua no cambia.',
      ],
    },
  ],
  tips: [
    'Si el editor ya tiene un borrador, las dos acciones preguntan primero con **¿Reemplazar tu borrador?**: pulsa **Reemplazar el borrador**, o cancela para conservarlo.',
    'En un diario compartido, añade el nombre de un coautor para enlazar a su entrada: `[[2026-05-12#1@maya]]`.',
  ],
  limits: [
    '**Escribir una respuesta** se ofrece en las entradas con fecha anterior a hoy, y ninguna de las dos acciones en una cápsula del tiempo sellada.',
    'Una imagen colocada en el texto de la entrada antigua pasa a ser su descripción en la copia, ya que la imagen se queda con la entrada antigua.',
  ],
};

export default article;
