import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'cant-sign-in',
  category: 'troubleshooting',
  title: 'No puedes iniciar sesión',
  summary: 'Lo que significa cada mensaje de inicio de sesión, y qué hacer con una contraseña, un código, Google o el inicio de sesión único.',
  route: '/login',
  related: ['sign-in', 'change-password', 'two-factor', 'email-not-arriving', 'contact-support'],
  sections: [
    {
      heading: '«Correo o contraseña incorrectos.»',
      paragraphs: [
        'El correo, el nombre de usuario o la contraseña no coinciden con ninguna cuenta. Revisa si hay una errata y si está activado el bloqueo de mayúsculas, o prueba con tu nombre de usuario en lugar de tu correo. El mensaje es el mismo cuando ninguna cuenta tiene esa dirección, para que nadie pueda saber quién tiene una.',
      ],
      steps: [
        '¿Sigue rechazándose? Pulsa **¿Olvidaste tu contraseña?** y pon una contraseña nueva desde el enlace enviado por correo.',
        '¿Te registraste con Google o con el inicio de sesión único? Vuelve a usar **Continuar con Google** o **Continuar con SSO**: una cuenta así puede no tener contraseña.',
      ],
    },
    {
      heading: '«Demasiados intentos. Espera un momento y vuelve a intentarlo.»',
      paragraphs: [
        'El inicio de sesión permite 5 intentos en 15 minutos. Espera un poco y vuelve a intentarlo.',
      ],
    },
    {
      heading: 'El código no funciona',
      paragraphs: [
        '«Código de verificación incorrecto o caducado.» El código se escribió mal o es demasiado antiguo: pulsa **Volver a enviar el código** y usa el correo más reciente. «Este código de verificación ya se usó.» Cada código funciona una vez. «Este intento de inicio de sesión caducó. Empieza de nuevo.» Un intento de inicio de sesión dura 10 minutos: vuelve atrás y escribe de nuevo tu contraseña.',
      ],
    },
    {
      heading: 'Google o el inicio de sesión único',
      paragraphs: [
        '«El correo de tu cuenta de Google falta o no está verificado.» y «Tu cuenta de inicio de sesión único está incompleta o no está verificada.» significan que tu proveedor no confirmó tu dirección: verifícala primero allí. «El inicio de sesión con Google no está disponible en este momento.» significa que no se puede usar por ahora: inicia sesión con tu correo y tu contraseña. «El inicio de sesión con SSO no se completó. Vuelve a intentarlo, o inicia sesión con tu correo y tu contraseña de Thoughty.» significa que se interrumpió el paso por tu proveedor.',
      ],
    },
    {
      heading: 'Tu sesión terminó',
      paragraphs: [
        '«Tu sesión caducó. Vuelve a iniciar sesión.» o «Tu sesión ya no es válida. Vuelve a iniciar sesión.» Se cerró tu sesión: después de 7 días sin usar Thoughty, después de un cambio de contraseña o desde otro dispositivo. Vuelve a iniciar sesión; un borrador que estabas escribiendo se queda en el dispositivo.',
      ],
    },
  ],
  limits: [
    '«Esta cuenta se eliminó. Contacta con el soporte si crees que es un error.» Una cuenta eliminada no puede volver a iniciar sesión.',
    '«Este enlace de registro no es válido, caducó o ya se usó.» Vuelve a registrarte para recibir un enlace nuevo.',
  ],
};

export default article;
