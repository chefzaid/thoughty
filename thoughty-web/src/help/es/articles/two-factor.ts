import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'two-factor',
  category: 'privacy-and-account',
  title: 'Activar los códigos de inicio de sesión en dos pasos',
  summary: 'Pide un código de 6 cifras por correo después de tu contraseña cada vez que inicias sesión.',
  route: '/profile',
  related: ['sign-in', 'verify-email', 'pin-lock', 'active-sessions'],
  sections: [
    {
      heading: 'Activarlos',
      steps: [
        'Abre **Perfil** y busca **Autenticación en dos pasos** en la sección **Privacidad**.',
        'Pulsa **Activar la autenticación en dos pasos**. Thoughty envía un código de 6 cifras a tu dirección verificada.',
        'Escríbelo en **Código de verificación** y pulsa **Confirmar y activar**. El estado pasa a **Activada**.',
      ],
      screenshot: {
        id: 'two-factor-setup',
        alt: 'El ajuste Autenticación en dos pasos, Desactivada, con el campo Código de verificación, el botón Confirmar y activar y el mensaje Escribe el código enviado a tu correo verificado.',
        caption: 'El código llega por correo; escríbelo para activar la autenticación en dos pasos.',
      },
    },
    {
      heading: 'Iniciar sesión con ellos',
      paragraphs: [
        'Después de tu contraseña, la página de inicio de sesión pide el código enviado a tu correo. Funciona durante 10 minutos y una sola vez; **Volver a enviar el código** envía uno nuevo.',
      ],
    },
    {
      heading: 'Desactivarlos',
      steps: [
        'Pulsa **Desactivar la autenticación en dos pasos**.',
        'Escribe tu **Contraseña actual** y vuelve a pulsar **Desactivar la autenticación en dos pasos**.',
      ],
    },
  ],
  tips: [
    'Con la autenticación en dos pasos activada, restablecer un PIN olvidado también pide un código del correo.',
  ],
  limits: [
    'Necesita una cuenta con contraseña y una dirección de correo verificada: el perfil dice «Los códigos por correo solo están disponibles para las cuentas con contraseña.» o «Verifica tu correo antes de activar la autenticación en dos pasos.»',
    'Los códigos solo llegan por correo: no hay aplicación de autenticación.',
    'Un código incorrecto o antiguo dice «Código de verificación incorrecto o caducado.»',
  ],
};

export default article;
