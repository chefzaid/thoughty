import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'your-profile',
  category: 'privacy-and-account',
  title: 'Tu nombre, tu foto y tu perfil',
  summary: 'Pon tu nombre y tu foto, y los datos personales que solo ves tú, en la parte de arriba de tu perfil.',
  route: '/profile',
  related: ['verify-email', 'language-and-theme', 'reading-comfort', 'leaderboard', 'download-your-data'],
  sections: [
    {
      heading: 'Tu foto',
      steps: [
        'Abre **Perfil** (tu foto y tu nombre, a la derecha del menú).',
        'Pulsa **Cambiar la foto de perfil** en la foto redonda de arriba.',
        'Elige una imagen (hasta 5 MB), arrástrala y usa **Zoom** para encuadrarla en el círculo.',
        'Pulsa **Guardar** en la ventana, y luego **Guardar los cambios** al final de la página.',
      ],
      paragraphs: [
        'Tu foto aparece en el menú, junto a tu nombre en el feed y en tus entradas de un diario que compartes con otros escritores. Sin foto, la sustituye la primera letra de tu nombre.',
      ],
    },
    {
      heading: 'Tu información personal',
      steps: [
        'En **Información personal**, rellena lo que quieras: tu **Nombre completo**, una breve **Biografía**, tu **Cumpleaños** y tu **Género**. Todos son opcionales.',
        'Pulsa **Guardar los cambios** al final de la página.',
      ],
      screenshot: {
        id: 'profile-personal',
        alt: 'La parte de arriba de la página Perfil: la foto redonda de Robin, todavía la primera letra del nombre, con @robin, la insignia Verificado y Miembro desde 2026, y luego la sección Información personal con los campos Nombre completo, Biografía, Correo, Cumpleaños y Género, con el cumpleaños todavía vacío.',
        caption: 'Tu foto y los datos de la parte de arriba de tu perfil.',
      },
      paragraphs: [
        'Tu nombre completo aparece arriba de tu perfil y en el menú. En el feed y en los mensajes, los demás escritores ven tu nombre de usuario.',
      ],
    },
    {
      heading: 'Tu dirección de correo',
      paragraphs: [
        'El campo **Correo** muestra la dirección de tu cuenta, y no se puede cambiar ahí. Una insignia **Verificado** junto a tu nombre significa que está confirmada.',
      ],
    },
  ],
  tips: [
    '«Miembro desde», bajo tu nombre, da el año de tu primera entrada.',
    'Cada uno de los demás ajustes del perfil, de **Apariencia** a **Configuración de la IA**, tiene su propio artículo.',
  ],
  limits: [
    'Tu biografía, tu cumpleaños y tu género se guardan con tus ajustes y no se muestran a nadie más. Están en la descarga de tus datos.',
    'Tu foto, tu nombre y tus datos solo se guardan cuando pulsas **Guardar los cambios**.',
  ],
};

export default article;
