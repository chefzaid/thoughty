import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'appeal-a-decision',
  category: 'moderation',
  title: 'Apelar una decisión',
  summary: 'Pide que se vuelva a revisar una decisión de moderación, mediante el formulario de contacto.',
  route: '/contact?topic=appeal',
  related: ['moderation-decisions', 'report-an-entry', 'contact-support'],
  sections: [
    {
      heading: 'Enviar una apelación',
      steps: [
        'Abre la campana y pulsa **Apelar esta decisión** bajo la decisión.',
        'Se abre la página de contacto, marcada como apelación. Rellena tu **Nombre** y tu **Correo**.',
        'En **Mensaje**, indica de qué entrada o decisión se trata y por qué no estás de acuerdo.',
        'Pulsa **Enviar el mensaje**.',
      ],
      screenshot: {
        id: 'contact-appeal',
        alt: 'El formulario Enviar un mensaje con la nota Estás apelando una decisión de moderación, los campos Nombre, Correo y Mensaje, y el botón Enviar el mensaje.',
        caption: 'Una persona lee cada apelación.',
      },
    },
    {
      heading: 'Lo que pasa después',
      paragraphs: [
        'Tu apelación llega por correo al equipo de Thoughty, marcada como apelación, y una persona te responde por correo. Si se acepta, un administrador puede levantar una suspensión o una prohibición, y la campana te avisa cuando se restablece tu opción de compartir.',
      ],
    },
  ],
  limits: [
    'El mensaje tiene de 10 a 5000 caracteres. No incluyas contraseñas ni nada que no pondrías en un correo.',
  ],
};

export default article;
