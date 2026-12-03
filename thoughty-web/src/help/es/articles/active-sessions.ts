import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'active-sessions',
  category: 'privacy-and-account',
  title: 'Ver dónde tienes la sesión iniciada y cerrar otros dispositivos',
  summary: 'Muestra los navegadores con la sesión iniciada en tu cuenta, y cierra los que ya no usas.',
  route: '/profile',
  related: ['account-activity', 'sign-in', 'change-password', 'two-factor'],
  sections: [
    {
      heading: 'Tus sesiones activas',
      paragraphs: [
        'Cada navegador o dispositivo con la sesión iniciada en tu cuenta es una sesión. Abre **Perfil** y busca **Sesiones activas** en la sección **Privacidad**: cada una muestra cuándo se creó y cuándo caduca. La que estás usando es la **Sesión actual**.',
      ],
      screenshot: {
        id: 'active-sessions',
        alt: 'La tabla Sesiones activas: la Sesión actual y las sesiones 38 y 35, cada una con sus fechas de creación y de caducidad y un botón Revocar, el de la actual en gris, y debajo el botón Cerrar las demás sesiones.',
        caption: 'Tres sesiones: este navegador y otros dos.',
      },
    },
    {
      heading: 'Terminar una sesión',
      steps: [
        'Pulsa **Revocar** en la sesión para terminarla. Ese navegador queda desconectado, y pierde sus actualizaciones en directo en el acto.',
        'O pulsa **Cerrar las demás sesiones** para terminar todas las sesiones salvo esta.',
      ],
    },
  ],
  tips: [
    'Una sesión caduca 7 días después de su último uso; cada vez que vuelves, empieza de nuevo.',
    'Cambiar o restablecer tu contraseña, y eliminar tu cuenta, también terminan todas las sesiones.',
  ],
  limits: [
    'La lista no nombra el navegador de cada sesión: **Actividad de la cuenta**, justo debajo, dice desde qué navegador y qué sistema se hizo cada inicio de sesión.',
    'No puedes revocar la sesión que estás usando: pulsa **Cerrar sesión** en su lugar.',
  ],
};

export default article;
