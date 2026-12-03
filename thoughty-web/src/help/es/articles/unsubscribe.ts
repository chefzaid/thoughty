import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'unsubscribe',
  category: 'notifications-and-emails',
  title: 'Dejar de recibir un correo',
  summary: 'Desactiva un correo desde el propio correo con un clic, o desde tu perfil.',
  route: '/profile',
  related: ['email-choices', 'writing-reminder-email', 'monthly-recap-email', 'on-this-day'],
  sections: [
    {
      heading: 'Desde el correo',
      steps: [
        'Al final del correo, pulsa el enlace para dejar de recibir estos correos. No hace falta iniciar sesión.',
        'La página **Darse de baja** dice qué correo se desactivó, como «Ya no recibirás correos de resumen mensual.»',
      ],
      paragraphs: [
        'Solo se detiene ese correo; los demás se quedan como estaban. Tu aplicación de correo también puede ofrecer su propio botón para darse de baja, que hace lo mismo. La pregunta semanal de las memorias no tiene ese enlace: su correo remite a **Ajustes de las memorias**.',
      ],
    },
    {
      heading: 'Desde tu perfil',
      paragraphs: [
        'En **Perfil**, desactiva el interruptor del correo, como **Enviarme un resumen mensual por correo**. Para la pregunta de las memorias, desactiva **Enviarme por correo la pregunta de cada semana** en **Ajustes de las memorias**.',
      ],
    },
  ],
  tips: [
    '¿Desactivaste uno por error? Vuelve a activarlo en tu perfil cuando quieras.',
  ],
  limits: [
    'El enlace que detiene los recordatorios de escritura también detiene el recordatorio de cada diario.',
    'Los correos sobre tu cuenta, como un enlace para restablecer la contraseña o un código de inicio de sesión, no se pueden detener.',
    'Un enlace antiguo o dañado dice «Este enlace para darse de baja no es válido. Desactiva los correos en tu perfil.»',
  ],
};

export default article;
