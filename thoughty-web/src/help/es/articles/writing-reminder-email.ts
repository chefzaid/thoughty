import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'writing-reminder-email',
  category: 'notifications-and-emails',
  title: 'Recibir un recordatorio para escribir',
  summary: 'Un correo breve o una notificación en tus dispositivos a la hora que elijas, los días en que todavía no has escrito, para todo tu diario o para un solo diario.',
  route: '/profile',
  related: ['email-choices', 'install-thoughty', 'quiet-mode', 'diaries', 'unsubscribe'],
  sections: [
    {
      heading: 'Activarlo',
      steps: [
        'Abre **Perfil** y busca **Recordatorio de escritura por correo**.',
        'Activa **Recordarme escribir por correo**.',
        'Elige la **Hora de envío** (las 20:00 salvo que la cambies), y el **Diario**, o **Todos los diarios**. La hora es la de tu zona horaria, configurada en **Perfil** › **Hora y calendario**.',
      ],
      paragraphs: [
        'Cada día sin una entrada en ese diario (o en ningún diario), el correo llega a esa hora. Dice cuántos días seguidos mantendría una entrada escrita hoy, y su enlace abre el editor en ese diario.',
      ],
    },
    {
      heading: 'En tu teléfono o tu computadora',
      steps: [
        'En el dispositivo, abre **Perfil** y busca **Recordatorio de escritura en tus dispositivos**.',
        'Activa **Recordatorio de escritura en este dispositivo**, y permite las notificaciones cuando el navegador lo pregunte.',
      ],
      paragraphs: [
        'El recordatorio llega entonces a ese dispositivo como notificación, los mismos días, a la misma hora y para el mismo diario que el correo, esté el correo activado o no. Al pulsarla se abre el editor en ese diario. Actívalo en cada navegador en el que lo quieras: aparecen en **Dispositivos con el recordatorio**, con cuándo se añadió cada uno, y **Quitar** lo detiene en cualquiera de ellos.',
      ],
      screenshot: {
        id: 'writing-reminder-device',
        alt: 'La sección Recordatorio de escritura en tus dispositivos del Perfil: Recordatorio de escritura en este dispositivo está activado, y Dispositivos con el recordatorio muestra Safari en iOS, añadido el 2 de mayo de 2026, y Chrome en Linux, marcado Este dispositivo, cada uno con un botón Quitar.',
        caption: 'El recordatorio en este dispositivo, y en todos los que lo tienen.',
      },
    },
    {
      heading: 'Un recordatorio para un solo diario',
      steps: [
        'En **Gestionar diarios**, edita el diario.',
        'En **Recordatorio de escritura**, elige una hora en lugar de **Como en el Perfil**, y guarda.',
      ],
      paragraphs: [
        'Ese diario tiene entonces su propio recordatorio, cada día sin una entrada en él, aunque el de tu perfil esté desactivado. Usa tu zona horaria, como todos los recordatorios, y también llega a tus dispositivos con el recordatorio.',
      ],
    },
  ],
  tips: [
    'En modo tranquilo, el correo y la notificación no incluyen el recuento de días.',
    'En iPhone y iPad, las notificaciones necesitan Thoughty instalado en la pantalla de inicio: activa el recordatorio desde la aplicación instalada.',
  ],
  limits: [
    'El correo y la notificación no contienen nada de tu diario: ningún título, ningún texto. La notificación pasa por el servicio push de tu navegador (Google, Mozilla, Microsoft o Apple), cifrada para tu dispositivo.',
    'Las entradas de la papelera no cuentan como escritura.',
    'El enlace del correo para detener los recordatorios detiene todos los correos, el del perfil y el de cada diario; las notificaciones solo se detienen desde **Recordatorio de escritura en este dispositivo** o **Quitar**.',
    'Cerrar sesión deja el recordatorio en ese dispositivo: desactívalo allí antes, o quita el dispositivo desde otro.',
  ],
};

export default article;
