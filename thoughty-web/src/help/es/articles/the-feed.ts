import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'the-feed',
  category: 'sharing-and-social',
  title: 'Leer el feed',
  summary: 'Las entradas públicas de otros escritores, las personas y los temas que sigues, tus propias entradas públicas y las que guardaste, en cuatro pestañas.',
  route: '/feed',
  related: ['follow-writers', 'likes-and-comments', 'saved-entries', 'mute-and-block', 'leaderboard', 'report-an-entry'],
  sections: [
    {
      heading: 'Las cuatro pestañas',
      paragraphs: [
        'Abre **Social** › **Feed**. **Comunidad** muestra las entradas públicas de todos los escritores, de la más reciente a la más antigua, y carga más a medida que te desplazas. **Siguiendo** conserva las de los escritores y los temas que sigues. **Mis entradas públicas** muestra las tuyas como las ven los demás, y **Guardadas** las entradas que guardaste.',
        'Las entradas compartidas solo contigo llevan una marca **Compartida contigo**.',
      ],
      screenshot: {
        id: 'feed-community',
        alt: 'La página Feed: el botón Clasificación, las pestañas Comunidad, Siguiendo, Mis entradas públicas y Guardadas, el campo de búsqueda y dos entradas de maya, la segunda marcada Compartida contigo, cada una con sus botones de me gusta, escuchar, Guardar, Escribir sobre esto y comentarios.',
        caption: 'La pestaña Comunidad, con una entrada compartida contigo.',
      },
    },
    {
      heading: 'Temas y búsqueda',
      paragraphs: [
        'Pulsa una etiqueta bajo una entrada para abrir su tema: las entradas públicas que llevan esa etiqueta. **Seguir el tema** las añade a tu pestaña **Siguiendo**, y **Mostrar todos los temas** lo cierra.',
        'El campo de búsqueda encuentra entradas públicas por las palabras de su título, su texto y sus etiquetas, con los operadores de búsqueda del diario como `"frase exacta"` y `-palabra`.',
      ],
    },
    {
      heading: 'Entradas nuevas mientras lees',
      paragraphs: [
        'Cuando un escritor al que sigues publica mientras el feed está abierto, aparece arriba **Entradas nuevas de personas a las que sigues**. No se mueve nada hasta que pulsas **Mostrar**, que vuelve a cargar el feed desde arriba.',
      ],
      screenshot: {
        id: 'feed-new-entries',
        alt: 'El aviso Entradas nuevas de personas a las que sigues con su botón Mostrar, encima de la primera entrada del feed.',
        caption: 'El aviso nunca dice cuántas: pulsa Mostrar cuando quieras.',
      },
    },
    {
      heading: 'Más en cada entrada',
      paragraphs: [
        'El botón del altavoz lee la entrada en voz alta, o sigue leyendo las siguientes. **Escribir sobre esto** abre el editor con una cita breve de la entrada y el nombre de quien la escribió, en una entrada privada con la fecha de hoy.',
      ],
    },
    {
      heading: 'Quedarte fuera del feed',
      paragraphs: [
        'Todas las cuentas comparten en el feed, pero tus entradas siguen siendo privadas hasta que haces pública una. Para salir, abre **Perfil** y, en **Entradas públicas**, desactiva **Compartir en el feed público**. Thoughty pide confirmación y luego hace privadas todas tus entradas públicas.',
        'Puedes seguir leyendo el feed, seguir a otros, dar me gusta y comentar, y compartir entradas con personas seleccionadas. Ninguna de tus entradas puede ser pública, y quedas fuera de la clasificación y del karma. Volver a activarlo no hace pública ninguna entrada.',
      ],
    },
  ],
  tips: [
    'Una notificación sobre una entrada la abre sola en el feed, con sus comentarios abiertos. **Mostrar todo el feed** trae de vuelta el resto.',
  ],
  limits: [
    'Solo aparecen las entradas públicas y las compartidas contigo. Las entradas privadas, archivadas, moderadas y eliminadas nunca aparecen, y los estados de ánimo nunca se muestran.',
    'El aviso aparece en las pestañas **Comunidad** y **Siguiendo**, y no mientras hay un tema o una búsqueda abiertos.',
    'Las actualizaciones sin recargar necesitan la conexión en directo de la aplicación. Sin ella, las entradas nuevas se ofrecen en unos minutos.',
    'El feed no está disponible mientras tu servidor ha pausado el uso compartido.',
  ],
};

export default article;
