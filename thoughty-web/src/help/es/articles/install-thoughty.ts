import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'install-thoughty',
  category: 'notifications-and-emails',
  title: 'Instalar Thoughty en tu teléfono o tu computadora',
  summary: 'Añade Thoughty a tu pantalla de inicio como una aplicación, comparte contenido hacia él desde otras aplicaciones, recibe el recordatorio de escritura como notificación y conoce lo que todavía no hace.',
  route: '/journal',
  related: ['writing-reminder-email', 'offline', 'attachments', 'email-choices', 'the-bell'],
  sections: [
    {
      heading: 'Instalarlo',
      steps: [
        'Abre Thoughty en tu navegador e inicia sesión.',
        'En el menú del navegador, elige Instalar aplicación o Añadir a la pantalla de inicio (las palabras dependen del navegador).',
        'Thoughty se abre desde su propio icono, en su propia ventana.',
      ],
    },
    {
      heading: 'Compartir hacia Thoughty',
      paragraphs: [
        'Una vez instalado, en los navegadores que lo permiten (como Chrome en Android), Thoughty aparece en el menú para compartir de tu teléfono. Comparte una página, un enlace, un texto, fotos o archivos desde otra aplicación: el editor se abre con ellos como una entrada privada de hoy, y pregunta antes de reemplazar un borrador.',
      ],
    },
    {
      heading: 'El recordatorio de escritura como notificación',
      paragraphs: [
        'Instalado o no, Thoughty puede mostrar el recordatorio de escritura como notificación en este teléfono o esta computadora: activa **Recordatorio de escritura en este dispositivo** en **Perfil**. En iPhone y iPad, instala antes Thoughty y actívalo desde la aplicación instalada.',
      ],
    },
    {
      heading: 'Sin conexión',
      paragraphs: [
        'Una vez abierto en línea en un dispositivo, Thoughty también se abre sin conexión, y guarda tu borrador en el dispositivo hasta que se pueda guardar.',
      ],
    },
  ],
  limits: [
    'El recordatorio de escritura es la única notificación que Thoughty envía a un dispositivo: los avisos de la campana y los mensajes se quedan en la aplicación.',
    'Safari en iPhone no ofrece Thoughty en su menú para compartir.',
  ],
};

export default article;
