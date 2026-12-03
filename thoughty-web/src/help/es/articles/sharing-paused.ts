import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'sharing-paused',
  category: 'troubleshooting',
  title: 'Compartir está en pausa',
  summary: 'Por qué no puedes hacer pública una entrada ni compartir un enlace: tu servidor pausó el uso compartido, una decisión de moderación o un bloqueo.',
  route: '/feed',
  related: ['entry-visibility', 'private-share-links', 'moderation-decisions', 'pin-lock', 'feature-turned-off'],
  sections: [
    {
      heading: 'Tu servidor pausó el uso compartido',
      paragraphs: [
        'El feed sale del menú, y su página dice «Compartir está desactivado por ahora: el feed y los enlaces privados están en pausa. Nada de lo que compartiste ha cambiado, y todo vuelve cuando se reactive.» Las nuevas entradas se guardan como privadas, una entrada privada no se puede hacer pública ni compartir con personas seleccionadas, y la campana y los mensajes no están disponibles.',
        'Las personas que abren uno de tus enlaces privados ven **Compartir está en pausa**: «Los enlaces compartidos están desactivados por ahora. Este no se ha eliminado: vuelve a intentarlo más tarde.»',
        'Las entradas que ya son públicas siguen siéndolo, y todavía puedes editarlas o hacerlas privadas. Todo vuelve a estar como antes cuando se reactiva el uso compartido.',
      ],
    },
    {
      heading: 'El uso compartido de tu cuenta está en pausa',
      paragraphs: [
        '«Compartir está en pausa en tu cuenta por ahora, tras una decisión de moderación (consulta tus notificaciones). Puedes seguir escribiendo en privado.» La campana dice lo que se decidió, hasta cuándo, y ofrece **Apelar esta decisión**.',
      ],
    },
    {
      heading: 'Una entrada se queda privada',
      paragraphs: [
        '«Los diarios y las entradas bloqueados siguen siendo privados. Quita el bloqueo primero.» Una entrada bloqueada no se puede compartir, y sus enlaces dejan de abrirse mientras está bloqueada. Una cápsula del tiempo sellada se queda privada hasta que se abre.',
      ],
    },
  ],
  limits: [
    'Solo quien gestiona tu servidor puede volver a activar el uso compartido.',
  ],
};

export default article;
