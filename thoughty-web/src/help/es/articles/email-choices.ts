import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'email-choices',
  category: 'notifications-and-emails',
  title: 'Elegir los correos que recibes',
  summary: 'Los correos que Thoughty siempre envía sobre tu cuenta, los que puedes activar y cuándo llega cada uno.',
  route: '/profile',
  related: ['writing-reminder-email', 'monthly-recap-email', 'on-this-day', 'unsubscribe', 'email-not-arriving'],
  sections: [
    {
      heading: 'Los correos sobre tu cuenta',
      paragraphs: [
        'Llegan cuando los necesitas: el enlace para terminar el registro o para verificar una dirección, un enlace para restablecer la contraseña, un código de dos pasos, la confirmación de que tu cuenta se eliminó y un aviso cuando tu cuenta inicia sesión desde un navegador nuevo. Solo el último se puede desactivar, con **Avisarme por correo de un inicio de sesión desde un navegador nuevo** en **Perfil** › **Privacidad**.',
      ],
    },
    {
      heading: 'Los correos que eliges',
      paragraphs: [
        'Cada uno está desactivado hasta que lo activas. Los cuatro primeros tienen cada uno su sección en **Perfil**:',
      ],
      steps: [
        '**Un día como hoy por correo**: los días en que escribiste en años anteriores, esas entradas, cada una con su título y sus primeras líneas.',
        '**Resumen mensual por correo**: el día 1, algunas cifras y un recuerdo del mes que acaba de terminar.',
        '**Resumen del año por correo**: el 1 de enero, el año que acaba de terminar en cifras, etiquetas y estados de ánimo.',
        '**Recordatorio de escritura por correo**: cada día en que todavía no has escrito, un breve empujoncito.',
        'La pregunta semanal de las memorias: **Enviarme por correo la pregunta de cada semana**, en **Ajustes de las memorias**.',
      ],
    },
    {
      heading: 'Elegir la hora y el diario',
      steps: [
        'Activa el correo con su interruptor, como **Recordarme escribir por correo**.',
        'Elige la **Hora de envío**. Es una hora de tu zona horaria, configurada en **Perfil** › **Hora y calendario**.',
        'Elige el **Diario** que lee, o **Todos los diarios**. Cada cambio se guarda en el acto.',
      ],
      screenshot: {
        id: 'email-settings',
        alt: 'La sección Recordatorio de escritura por correo, activada, con la Hora de envío 20:00 en la zona horaria Europe/Paris, el Diario Todos los diarios, el próximo recordatorio posible el jueves 14 de mayo de 2026 a las 20:00 y lo que contiene el correo.',
        caption: 'Cada correo dice cuándo puede llegar el siguiente, y lo que contiene.',
      },
    },
  ],
  tips: [
    'Los correos se escriben en el idioma de **Perfil** › **Apariencia**.',
    'Los cuatro correos de **Perfil** tienen cada uno un enlace para dejar de recibirlos con un clic. La pregunta de las memorias se detiene en **Ajustes de las memorias**.',
  ],
  limits: [
    'Solo se envían a una dirección verificada. Hasta entonces, y en un servidor que no puede enviar correos, la sección dice «Todavía no podemos enviarte correos: tu dirección de correo debe estar verificada y este servidor debe poder enviar correos.»',
    'Un día, un mes o un año sin nada que contar no envía nada.',
  ],
};

export default article;
