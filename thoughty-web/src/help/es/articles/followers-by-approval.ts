import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'followers-by-approval',
  category: 'sharing-and-social',
  title: 'Aprobar a tus seguidores',
  summary: 'Haz que los nuevos seguidores pidan permiso antes, para que solo las personas que apruebas lean tus entradas públicas.',
  route: '/profile',
  related: ['follow-writers', 'share-with-selected-people', 'message-requests', 'mute-and-block'],
  sections: [
    {
      heading: 'Activarlo',
      steps: [
        'Abre **Perfil** › **Entradas públicas**.',
        'Activa **Seguidores con aprobación**. Se guarda en el acto.',
      ],
      paragraphs: [
        'Los seguidores que ya tienes siguen aprobados. A partir de ahora, **Seguir** en tus entradas pone **Pedir seguir** para todos los demás.',
      ],
    },
    {
      heading: 'Responder a una solicitud',
      paragraphs: [
        'La campana te avisa cuando alguien lo pide. En la pestaña **Siguiendo** del feed, **Te piden seguirte** muestra a esas personas, cada una con una marca para aprobar y una cruz para rechazar. A quien rechazas no se le avisa.',
      ],
    },
    {
      heading: 'Lo que ven los demás antes de que los apruebes',
      paragraphs: [
        'Un escritor al que no has aprobado ve tus entradas públicas como una tarjeta breve: tu nombre, el día y el título, con **Pedir seguir** en lugar del texto. Los temas y las búsquedas nunca muestran una entrada así.',
      ],
      screenshot: {
        id: 'feed-teaser',
        alt: 'Una entrada de lena mostrada como avance: su nombre, el 12 de mayo de 2026, el título Las cartas de mi abuela, la nota de que solo pueden leerla los seguidores que lena aprueba, y el botón Pedir seguir.',
        caption: 'Cómo se ve una entrada de un escritor que aprueba a sus seguidores antes de que te apruebe.',
      },
    },
    {
      heading: 'Cuando pides seguir a alguien',
      paragraphs: [
        'Pulsa **Pedir seguir**. El botón pone entonces **Solicitado**; vuelve a pulsarlo, o pulsa la cruz junto al escritor en **Pendientes de aprobación**, para retirar la solicitud.',
      ],
    },
  ],
  limits: [
    'Desactivar el interruptor pide confirmación antes, y luego aprueba todas las solicitudes pendientes (**Desactivar y aprobar**).',
    'Bloquear a un escritor también anula su solicitud.',
  ],
};

export default article;
