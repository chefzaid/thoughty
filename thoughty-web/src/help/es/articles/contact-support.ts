import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'contact-support',
  category: 'troubleshooting',
  title: 'Contactar con el soporte',
  summary: 'Escribe al equipo de Thoughty con el formulario de contacto, y sabe adónde van las ideas y las apelaciones.',
  route: '/contact',
  related: ['error-messages', 'appeal-a-decision', 'cant-sign-in', 'delete-account'],
  sections: [
    {
      heading: 'Enviar un mensaje',
      steps: [
        'Abre la página Contacto: **Contacto** al final de cada página pública, o **Escríbenos** al final de un artículo de ayuda.',
        'En **Enviar un mensaje**, rellena tu **Nombre** y el **Correo** al que responder (el tuyo ya está escrito si tienes la sesión iniciada).',
        'En **Mensaje**, di lo que estabas haciendo, lo que esperabas y lo que pasó, con las palabras exactas de cualquier mensaje.',
        'Pulsa **Enviar el mensaje**. La página dice «Gracias, tu mensaje se envió. Te responderemos por correo.»',
      ],
    },
    {
      heading: 'Ideas y apelaciones',
      paragraphs: [
        '¿Una idea para una función? Pulsa **Abrir el tablón de la comunidad**, debajo del formulario, para compartirla donde otros pueden votarla. Para pedir que se vuelva a revisar una decisión de moderación, usa **Apelar esta decisión** en la campana.',
      ],
    },
  ],
  limits: [
    'Un mensaje tiene de 10 a 5000 caracteres. No incluyas contraseñas ni nada que no pondrías en un correo.',
    'Una dirección puede enviar 5 mensajes por hora. Si la página dice «Ahora mismo no se pueden enviar mensajes desde esta página. Comparte tus ideas en el tablón de la comunidad.», tu servidor no puede enviarlos; «No se pudo enviar tu mensaje. Vuelve a intentarlo en unos minutos.» significa que el servidor de correo lo rechazó por ahora. Lo que escribiste se queda en el formulario.',
  ],
};

export default article;
