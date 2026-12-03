import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'language-and-theme',
  category: 'privacy-and-account',
  title: 'Elegir el idioma y el tema',
  summary: 'Elige inglés, francés o español y un aspecto claro u oscuro, antes de iniciar sesión y en tu perfil.',
  route: '/profile',
  related: ['create-account', 'sign-in', 'quiet-mode', 'email-choices', 'reading-comfort'],
  sections: [
    {
      heading: 'Antes de iniciar sesión',
      paragraphs: [
        'Las páginas públicas (la página de inicio, el inicio de sesión y el registro, el centro de ayuda, Contacto y las demás) siguen el idioma de tu navegador y el modo claro u oscuro de tu sistema.',
      ],
      steps: [
        'Usa **EN**, **FR** o **ES** en la barra de arriba de la página para cambiar el idioma.',
        'Usa el botón del sol o de la luna que hay al lado (**Usar el tema claro** o **Usar el tema oscuro**) para cambiar el aspecto.',
      ],
    },
    {
      heading: 'En tu cuenta',
      steps: [
        'Abre **Perfil** › **Apariencia**.',
        'Elige el **Idioma** y el **Tema**, y la letra y la comodidad de lectura si quieres.',
        'Pulsa **Guardar los cambios**. Te siguen a todos tus dispositivos.',
      ],
    },
  ],
  tips: [
    'Una cuenta nueva empieza en el idioma y el tema en que se mostró la página de registro.',
    'Los correos sobre tu cuenta, y los correos que eliges, se escriben en el idioma de tu perfil.',
  ],
  limits: [
    'La elección hecha antes de iniciar sesión se guarda solo en este navegador y no se envía a ningún sitio. Cuando inicias sesión, prevalecen los ajustes de tu perfil.',
    'El centro de ayuda y las demás páginas públicas tienen una dirección en cada idioma (`/fr/help` en francés, `/es/help` en español): la dirección decide el idioma en que se muestran.',
  ],
};

export default article;
