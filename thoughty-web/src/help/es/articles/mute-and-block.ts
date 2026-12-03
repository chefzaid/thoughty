import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'mute-and-block',
  category: 'sharing-and-social',
  title: 'Silenciar o bloquear a un escritor',
  summary: 'Deja a un escritor fuera de tu feed, o impide que se vean o se contacten entre ustedes. A ninguno se le avisa.',
  route: '/feed',
  related: ['report-an-entry', 'follow-writers', 'comment-controls', 'message-requests', 'shared-diaries'],
  sections: [
    {
      heading: 'Silenciar o bloquear desde el feed',
      steps: [
        'Pulsa el botón ⋯ junto al nombre del escritor en el feed.',
        'Elige silenciarlo o bloquearlo. Bloquear te pide que lo confirmes con **Bloquear**.',
      ],
      screenshot: {
        id: 'writer-menu',
        alt: 'El menú junto al nombre de maya en el feed: Escribir a maya, Silenciar a maya, Bloquear a maya y Reportar esta entrada.',
        caption: 'El mismo menú permite escribir al escritor o reportar la entrada.',
      },
    },
    {
      heading: 'Lo que hace cada uno',
      paragraphs: [
        'Silenciar saca sus entradas de tus pestañas **Comunidad** y **Siguiendo**, y sus comentarios de todos los hilos que lees, en el acto. El seguimiento y tu lista de guardadas se mantienen. Sus mensajes siguen contando junto a **Mensajes**, pero quedan fuera de la campana.',
        'Bloquear anula los seguimientos entre ustedes en ambos sentidos, y saca a cada uno del feed, los comentarios, los seguidores, la clasificación, la lista de guardadas y los mensajes del otro. Ninguno de los dos puede seguir, comentar, dar me gusta ni guardar las entradas del otro.',
      ],
    },
    {
      heading: 'Deshacerlo',
      steps: [
        'Abre **Perfil** › **Privacidad** › **Personas silenciadas y bloqueadas**.',
        'Pulsa **Dejar de silenciar** o **Desbloquear** junto al escritor.',
      ],
      paragraphs: [
        'Desbloquear no devuelve ni los seguimientos ni las entradas guardadas.',
      ],
    },
  ],
  tips: [
    'Para que un administrador revise una entrada, repórtala desde el mismo menú.',
  ],
  limits: [
    'Al escritor nunca se le avisa de que lo silenciaste o lo bloqueaste.',
    'Bloquear a un escritor también lo saca de tus diarios compartidos, y a ti de los suyos. Las entradas que escribió en los tuyos se quedan ahí, como tuyas.',
  ],
};

export default article;
