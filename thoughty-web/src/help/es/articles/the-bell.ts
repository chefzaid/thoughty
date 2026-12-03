import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'the-bell',
  category: 'notifications-and-emails',
  title: 'La campana y lo que te cuenta',
  summary: 'Los comentarios, los me gusta, los nuevos seguidores, las solicitudes de seguimiento, los mensajes y las decisiones de moderación, en una sola lista del menú.',
  route: '/journal',
  related: ['messages-notifications', 'quiet-mode', 'likes-and-comments', 'followers-by-approval', 'live-updates', 'writing-reminder-email'],
  sections: [
    {
      heading: 'Lo que llega a la campana',
      paragraphs: [
        'La campana junto a la captura rápida, en el menú, te avisa cuando alguien comenta una de tus entradas públicas, le da me gusta o da me gusta a tu comentario, da me gusta o comenta un chat con la IA que compartiste bajo una entrada, empieza a seguirte, o pide seguirte mientras **Seguidores con aprobación** está activado. También llegan los mensajes sin leer, una línea por conversación, y una decisión de moderación sobre una de tus entradas, con **Apelar esta decisión**.',
        'El número de la campana cuenta lo que llegó desde la última vez que la abriste (99+ a partir de 99).',
      ],
      screenshot: {
        id: 'notifications-bell',
        alt: 'La lista Notificaciones: ines pide seguirte, maya comentó Paseo junto al río con la cita de su comentario y a sam le gustó Paseo junto al río, todas marcadas Nueva; luego a sam le gustó tu comentario, y lena empezó a seguirte.',
        caption: 'Cada tipo de notificación, la más reciente primero. Las nuevas están marcadas como Nueva.',
      },
    },
    {
      heading: 'Abrirla',
      steps: [
        'Pulsa la campana. Se muestran las 30 notificaciones más recientes, la más reciente primero, y abrir la lista las marca todas como leídas.',
        'Pulsa una notificación sobre una entrada para abrirla en el feed con sus comentarios, y **Mostrar todo el feed** para volver. Un mensaje abre su conversación; un nuevo seguidor no tiene enlace.',
        'Pulsa `Esc` para cerrar la lista.',
      ],
    },
    {
      heading: 'Cuándo desaparece una notificación',
      paragraphs: [
        'Las notificaciones se leen de los propios me gusta, comentarios y seguimientos: un me gusta retirado, un comentario eliminado u oculto, un seguimiento terminado o una entrada hecha privada se llevan su notificación. Leer una conversación hace desaparecer su línea.',
      ],
    },
  ],
  tips: [
    'En modo tranquilo, la campana muestra un punto en lugar del número.',
  ],
  limits: [
    'Las notificaciones solo están en la aplicación: Thoughty no envía ningún correo ni notificación al teléfono por ellas. El recordatorio de escritura es la única notificación que puede llegar a tu teléfono o tu computadora (**Recordatorio de escritura en este dispositivo** en **Perfil**).',
    'No llega nada de un escritor al que silenciaste o bloqueaste, o que te bloqueó.',
    'La campana no está disponible mientras tu servidor ha pausado el uso compartido.',
  ],
};

export default article;
