import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-eras',
  category: 'highlights-and-memories',
  title: 'Nombrar las etapas de tu vida',
  summary: 'Pon nombre a los periodos de tu vida, como La universidad o Los años en París, y luego lee y filtra por ellos.',
  route: '/profile#life-eras',
  related: ['filters', 'read-like-a-book', 'saved-searches', 'memoir', 'life-timeline'],
  sections: [
    {
      heading: 'Añadir una etapa',
      steps: [
        'Abre **Perfil** y ve a **Etapas de la vida**.',
        'En **Añadir una etapa de la vida**, escribe un **Nombre** y elige una **Fecha de inicio**.',
        'Elige una **Fecha de fin**, o déjala vacía mientras la etapa sigue en curso.',
        'Si quieres, añade un **Emoji**, marca **Darle un color** y escribe una **Nota**.',
        'Pulsa **Añadir la etapa**.',
      ],
      screenshot: {
        id: 'life-eras-profile',
        alt: 'La sección Etapas de la vida del perfil con tres etapas, La universidad, Los años en Lyon y Los años del huerto, cada una con sus fechas y sus botones de editar y eliminar, y debajo el formulario Añadir una etapa de la vida.',
        caption: 'Tres etapas. La última sigue en curso.',
      },
    },
    {
      heading: 'Usar tus etapas',
      paragraphs: [
        'En el diario, el menú **Etapa de la vida** de los filtros muestra solo las entradas de una etapa, en la lista y en el calendario. Combinado con **Leer**, te permite releer todo un periodo de tu vida como un libro.',
        'Las etapas pueden solaparse: un viaje puede estar dentro de los años en una ciudad.',
      ],
    },
    {
      heading: 'Cambiar o eliminar una',
      paragraphs: [
        'Pulsa el lápiz junto a una etapa para cambiarla y luego **Guardar los cambios**. Pulsa la papelera para eliminarla, después de confirmar. Tus entradas se quedan como están, y las búsquedas guardadas filtradas por ella muestran entonces todas las fechas.',
      ],
    },
  ],
  tips: [
    'Los libros pueden tener un capítulo por etapa, y las respuestas de las memorias se pueden situar en una etapa.',
  ],
  limits: [
    'Puedes nombrar hasta 100 etapas.',
  ],
};

export default article;
