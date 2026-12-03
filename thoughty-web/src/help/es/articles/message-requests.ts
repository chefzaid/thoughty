import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'message-requests',
  category: 'messages',
  title: 'Solicitudes de mensaje',
  summary: 'Deja que los escritores con los que no se siguen mutuamente te envíen un primer mensaje, y responde a los que recibes.',
  route: '/messages',
  related: ['messages', 'mute-and-block', 'followers-by-approval', 'delete-messages'],
  sections: [
    {
      heading: 'Aceptar solicitudes',
      steps: [
        'Abre **Perfil** › **Entradas públicas**.',
        'Activa **Aceptar solicitudes de mensaje de personas a las que no sigo**. Se guarda en el acto, y está desactivado hasta que lo activas.',
      ],
    },
    {
      heading: 'Responder a una solicitud',
      paragraphs: [
        'Las solicitudes esperan en **Mensajes**, en **Solicitudes**, junto a **Conversaciones**, con cuántas esperan. Llegan sin ruido: sin notificación, sin correo, y no cuentan como no leídas.',
        'Abre una para leer su mensaje, y elige **Aceptar** para convertirla en una conversación normal, **Rechazar** para borrarla de tu lado, o bloquear a quien la escribió.',
      ],
      screenshot: {
        id: 'message-request',
        alt: 'La pestaña Solicitudes, Solicitudes (1), con una solicitud de ines abierta: su mensaje sobre los rábanos, la nota de que ines no te sigue, y los botones Aceptar, Rechazar y Bloquear a ines.',
        caption: 'Una solicitud es un mensaje, a la espera de tu respuesta.',
      },
    },
    {
      heading: 'Enviar una solicitud',
      steps: [
        'En el feed, pulsa el botón ⋯ junto al nombre del escritor y elige escribirle.',
        'Escribe un mensaje y pulsa **Enviar**.',
      ],
      paragraphs: [
        'Si se siguen mutuamente, se envía como un mensaje normal. Si no, se envía como solicitud, y puedes volver a escribir cuando la acepte.',
      ],
    },
  ],
  limits: [
    'Una solicitud solo llega a un escritor si acepta solicitudes y tú puedes ver sus entradas públicas. Si no, la ventana dice que por ahora no puedes escribirle, sin dar el motivo, para que nadie pueda averiguar quién acepta solicitudes.',
    'A quien rechazas no se le avisa, y no puede volver a escribirte hasta que se sigan mutuamente.',
    'Desactivar el ajuste conserva las solicitudes que ya esperan.',
    'Puedes enviar hasta 10 solicitudes por hora.',
  ],
};

export default article;
