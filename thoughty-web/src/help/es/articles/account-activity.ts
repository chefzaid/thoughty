import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'account-activity',
  category: 'privacy-and-account',
  title: 'Revisar la actividad de tu cuenta',
  summary: 'Mira los inicios de sesión y los cambios de seguridad del último año, y recibe un correo cuando un navegador nuevo inicia sesión.',
  route: '/profile',
  related: ['active-sessions', 'change-password', 'two-factor', 'download-your-data'],
  sections: [
    {
      heading: 'Lo que muestra',
      paragraphs: [
        'En **Perfil**, **Actividad de la cuenta** va debajo de las sesiones activas. De lo más reciente a lo más antiguo y de 50 en 50 (**Mostrar actividad más antigua** para ver más), muestra los inicios de sesión del último año, los inicios de sesión rechazados (una contraseña o un código incorrectos), los cierres de sesión, las otras sesiones cerradas, los cambios y restablecimientos de contraseña, los cambios en los dos pasos y en el PIN, las descargas de datos, las exportaciones del diario, los enlaces privados creados o revocados y los tokens de acceso creados o revocados.',
        'Cada línea dice cuándo pasó y desde qué navegador y qué sistema, como «Firefox en Windows». No se guarda ninguna dirección IP.',
      ],
    },
    {
      heading: 'Recibir un correo sobre un navegador nuevo',
      paragraphs: [
        '**Avisarme por correo de un inicio de sesión desde un navegador nuevo** está activado salvo que lo desactives. Cuando tu cuenta inicia sesión desde un navegador y un sistema que no ha usado en el último año, un correo dice cuáles y cuándo, con un enlace a tu perfil. Nunca contiene nada de lo que escribiste.',
      ],
    },
  ],
  tips: [
    '¿Hay algo que no reconoces? Cambia tu contraseña y pulsa **Cerrar las demás sesiones**.',
  ],
  limits: [
    'La actividad de hace más de un año se elimina.',
    'El correo sobre un navegador nuevo va a la dirección de tu cuenta; no llega por tu primerísimo inicio de sesión.',
  ],
};

export default article;
