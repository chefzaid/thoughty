import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'moderation-decisions',
  category: 'moderation',
  title: 'Cuando una decisión te afecta',
  summary: 'Lo que ves cuando un administrador actúa sobre una de tus entradas, y lo que queda intacto.',
  route: '/journal',
  related: ['appeal-a-decision', 'report-an-entry', 'entry-visibility', 'private-share-links', 'sharing-paused'],
  sections: [
    {
      heading: 'El aviso',
      paragraphs: [
        'Cuando un administrador actúa sobre los reportes de tu entrada, la campana te dice lo que se decidió y el motivo, nunca quién la reportó, con **Apelar esta decisión**. Un reporte desestimado no te dice nada.',
      ],
      screenshot: {
        id: 'moderation-notice',
        alt: 'Una notificación: Un administrador te pide que hagas privada «Paseo junto al río» antes del 21 de mayo de 2026 a las 23:59. Si para entonces sigue compartida, se ocultará del feed. Motivo: Otra cosa. Debajo, Apelar esta decisión.',
        caption: 'Cada decisión llega con una forma de apelarla.',
      },
    },
    {
      heading: 'Lo que puede decidir un administrador',
      paragraphs: [
        'Pedirte que hagas privada la entrada antes de una fecha. Si para entonces sigue compartida, se oculta del feed por sí sola.',
        'Ocultar la entrada del feed, o retirarla.',
        'Suspender tu opción de compartir hasta una fecha, o quitártela para siempre.',
      ],
    },
    {
      heading: 'Mientras tu opción de compartir está suspendida o retirada',
      paragraphs: [
        'Ninguna de tus entradas compartidas llega a nadie: salen del feed, de sus comentarios y me gusta, y de los mensajes que las compartían. No puedes hacer pública una entrada ni compartirla con personas seleccionadas, ni comentar las entradas de nadie, y una importación lo trae todo como privado.',
        'Cuando termina una suspensión, o un administrador la levanta, tus entradas vuelven al feed y la campana te dice que se restableció tu opción de compartir en público.',
      ],
    },
    {
      heading: 'Lo que queda intacto',
      paragraphs: [
        'Tu diario privado, tus me gusta, tus seguimientos, tus guardadas y tus mensajes quedan intactos. Puedes seguir editando una entrada ya compartida, o hacerla privada, y tus enlaces privados para compartir siguen funcionando.',
      ],
    },
  ],
  limits: [
    'Las entradas ocultadas o retiradas por la moderación siguen ocultas incluso después de que se restablezca tu opción de compartir.',
  ],
};

export default article;
