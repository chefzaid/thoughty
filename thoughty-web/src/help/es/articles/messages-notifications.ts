import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'messages-notifications',
  category: 'messages',
  title: 'Los mensajes sin leer y la campana',
  summary: 'Dónde te avisa Thoughty de los mensajes, comentarios, me gusta y seguidores nuevos.',
  route: '/messages',
  related: ['messages', 'group-conversations', 'likes-and-comments', 'quiet-mode', 'the-bell'],
  sections: [
    {
      heading: 'Los mensajes sin leer',
      paragraphs: [
        'El menú cuenta tus mensajes sin leer junto a **Mensajes**, con un punto en el grupo **Social** cerrado. En **Conversaciones**, cada conversación dice cuántos son nuevos.',
      ],
    },
    {
      heading: 'La campana',
      paragraphs: [
        'La campana junto a la nota rápida muestra cuántas notificaciones llegaron desde la última vez que la abriste. Al abrirla, muestra las 30 más recientes: los comentarios y los me gusta en tus entradas públicas, los me gusta en tus comentarios, los nuevos seguidores, las solicitudes para seguirte y una línea por cada conversación con mensajes sin leer, que cita el más reciente.',
        'Pulsa una notificación para abrir su entrada en el feed o su conversación. Leer una conversación hace desaparecer su notificación.',
      ],
      screenshot: {
        id: 'messages-bell',
        alt: 'La lista Notificaciones: maya te envió un mensaje, con la cita, marcada Nueva; a sam le gustó «Paseo junto al río», marcada Nueva; y sam comentó «Paseo junto al río», con la cita del comentario.',
        caption: 'Una conversación es una sola notificación, lleguen los mensajes que lleguen.',
      },
    },
    {
      heading: 'Actualizaciones en directo',
      paragraphs: [
        'Mientras Thoughty está abierto, los recuentos y la campana cambian en cuanto pasa algo. Sin la conexión en directo, se vuelven a leer cada minuto mientras la página está en primer plano.',
      ],
    },
  ],
  tips: [
    'En modo tranquilo, la campana y el menú muestran un punto sin el número.',
  ],
  limits: [
    'Las notificaciones solo están en la aplicación: no se envía ningún correo ni notificación push por ellas.',
    'No llega a la campana nada de un escritor al que silenciaste o bloqueaste, o que te bloqueó. Los mensajes de un escritor silenciado siguen contando junto a **Mensajes**.',
    'La campana y los Mensajes no están disponibles mientras tu servidor ha pausado el uso compartido.',
  ],
};

export default article;
