import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'messages',
  category: 'messages',
  title: 'Escribir a otro escritor',
  summary: 'Envía mensajes privados, de tú a tú, a los escritores que sigues y que te siguen.',
  route: '/messages',
  related: ['group-conversations', 'message-requests', 'share-in-a-message', 'delete-messages', 'messages-notifications'],
  sections: [
    {
      heading: 'Empezar una conversación',
      steps: [
        'Abre **Social** › **Mensajes**.',
        'En **Escribir a**, elige un escritor. Se abre tu conversación con él, siempre la misma.',
        'Escribe tu mensaje y pulsa **Enviar**, o `Intro`. `Mayús+Intro` empieza una línea nueva.',
      ],
      screenshot: {
        id: 'messages-conversation',
        alt: 'La página Mensajes: Escribir a con maya y sam y el botón Nuevo grupo, la lista Conversaciones con Caminantes del domingo y maya, y la conversación con maya, cuyo primer mensaje comparte la entrada Paseo junto al río con un enlace Abrir en el feed, encima del campo Escribe un mensaje y su botón Enviar.',
        caption: 'Tus mensajes están a la derecha, los suyos a la izquierda.',
      },
    },
    {
      heading: 'Tus conversaciones',
      paragraphs: [
        '**Conversaciones** muestra las que tienen al menos un mensaje, la más reciente primero, con el último mensaje y cuántos de los suyos no has leído.',
        'Una conversación muestra sus 50 mensajes más recientes; **Mostrar mensajes anteriores** carga el resto. Abrirla la marca como leída.',
        'Mientras Thoughty está abierto, un mensaje nuevo aparece en la conversación en el acto. Sin la conexión en directo, la conversación se vuelve a leer cada 20 segundos mientras la página está en primer plano.',
      ],
    },
    {
      heading: 'Cuando dejan de seguirse',
      paragraphs: [
        'En cuanto uno de los dos deja de seguir al otro, la conversación se puede seguir leyendo, pero no responder. Un bloqueo la oculta a los dos mientras dura.',
      ],
    },
  ],
  tips: [
    'El desenfoque de privacidad también desenfoca tus mensajes.',
    'Un escritor con el que no se siguen mutuamente puede escribirte una vez, si aceptas solicitudes de mensaje.',
  ],
  limits: [
    'Un mensaje es texto simple, de hasta 2000 caracteres. Uno que no se pudo enviar se queda en el campo con el motivo.',
    'Los mensajes no están disponibles mientras tu servidor ha pausado el uso compartido.',
    'Los mensajes solo llegan en la aplicación: no se envía ningún correo ni notificación push por ellos.',
  ],
};

export default article;
