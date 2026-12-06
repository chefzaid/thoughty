import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'email-not-arriving',
  category: 'troubleshooting',
  title: 'No llegó un correo de Thoughty',
  summary: 'Dónde puede estar un enlace de registro, un enlace para restablecer la contraseña, un código o un correo elegido que no llega, y cómo volver a pedirlo.',
  related: ['verify-email', 'create-account', 'change-password', 'email-choices', 'cant-sign-in'],
  sections: [
    {
      heading: 'Primeras comprobaciones',
      steps: [
        'Espera unos minutos y luego mira en tu carpeta de spam o de correo no deseado.',
        'Comprueba que escribiste bien la dirección. En la página de registro, **Usar otro correo** te devuelve al formulario.',
        'Vuelve a pedirlo: **Volver a enviar el correo** después del registro (una vez por minuto), **Volver a enviar el código** para un código de inicio de sesión, **Volver a enviar el correo de verificación** en **Perfil**, o de nuevo **¿Olvidaste tu contraseña?** para un enlace de restablecimiento.',
      ],
    },
    {
      heading: 'Un enlace que no funciona',
      paragraphs: [
        'Cada enlace funciona una vez: los enlaces de registro y de verificación durante 24 horas, un enlace para restablecer la contraseña durante una hora. Solo funciona el enlace de restablecimiento más reciente, así que usa el último correo que recibiste.',
      ],
    },
    {
      heading: 'Un correo que activaste',
      paragraphs: [
        '«Un día como hoy», el resumen mensual, el resumen del año, el recordatorio de escritura y la pregunta de las memorias solo se envían a una dirección verificada. Si la sección de **Perfil** dice «Todavía no podemos enviarte correos: tu dirección de correo debe estar verificada y este servidor debe poder enviar correos.», verifica antes tu dirección.',
        'Cada uno también dice cuándo puede llegar el siguiente. Un día, un mes o un año sin nada que contar no envía nada, y un recordatorio de escritura no llega un día en que ya escribiste. Revisa la **Hora de envío**, y tu zona horaria en **Perfil** › **Hora y calendario**.',
      ],
    },
  ],
  tips: [
    'Añade la dirección de Thoughty a tus contactos para que sus correos no se filtren.',
  ],
  limits: [
    'Un enlace para restablecer la contraseña solo se envía si una cuenta tiene esa dirección, pero la página dice lo mismo en ambos casos, por privacidad.',
    '«El envío de correos no está configurado en este servidor.» Tu servidor no puede enviar ningún correo: pregunta a quien lo gestiona.',
    'Demasiadas peticiones de un correo dicen «Demasiados intentos. Espera un momento y vuelve a intentarlo.»',
  ],
};

export default article;
