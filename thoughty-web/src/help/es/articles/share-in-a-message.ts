import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'share-in-a-message',
  category: 'messages',
  title: 'Compartir una entrada en un mensaje',
  summary: 'Envía una de tus entradas públicas a un escritor o a un grupo, con un mensaje, para hablar de ella.',
  route: '/journal',
  related: ['messages', 'group-conversations', 'entry-visibility', 'share-with-selected-people'],
  sections: [
    {
      heading: 'Compartirla',
      steps: [
        'En una entrada pública de tu diario, pulsa **Hablar de esta entrada** › **Con alguien**. Donde la IA está desactivada, el botón abre directamente la ventana.',
        'Escribe **Tu mensaje**.',
        'Elige un escritor en **Escribir a**, o un grupo en **O en un grupo**.',
        'Pulsa **Enviar y abrir la conversación**.',
      ],
      screenshot: {
        id: 'discuss-with-someone',
        alt: 'La ventana Hablar con alguien para Paseo junto al río, 13 de mayo de 2026: su regla, un mensaje en Tu mensaje, maya elegida en Escribir a, Caminantes del domingo en O en un grupo, y el botón Enviar y abrir la conversación.',
        caption: 'Cada lector ve la entrada solo mientras puede leerla en el feed.',
      },
    },
    {
      heading: 'En la conversación',
      paragraphs: [
        'El mensaje muestra «Entrada compartida:» con el título o el día de la entrada, y **Abrir en el feed**, que la abre con sus comentarios.',
        'Cuando la entrada se hace privada, se archiva, se modera o se elimina, el mensaje dice «La entrada compartida aquí ya no es pública.» y conserva su texto.',
      ],
    },
  ],
  limits: [
    'Solo se puede compartir una entrada pública, o una entrada compartida con personas seleccionadas, y en ese caso solo con una de ellas o con un grupo cuyos demás miembros estén todos entre ellas.',
  ],
};

export default article;
