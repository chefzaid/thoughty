import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'create-account',
  category: 'getting-started',
  title: 'Crea tu cuenta',
  summary: 'Regístrate con tu correo, confírmalo desde el enlace que te enviamos y elige cómo empezar.',
  route: '/register',
  related: ['the-menu', 'first-entry', 'diaries', 'sign-in', 'verify-email'],
  sections: [
    {
      heading: 'Registrarte',
      steps: [
        'En la página de inicio, pulsa **Registrarse**.',
        'Elige un **Nombre de usuario** y escribe tu **Correo** y una **Contraseña**.',
        'Vuelve a escribir la contraseña en **Confirmar la contraseña** y pulsa **Registrarse**.',
      ],
      paragraphs: [
        'Tu contraseña necesita al menos 8 caracteres, con una mayúscula, una minúscula, un número y un símbolo. El formulario muestra esta regla debajo del campo y te avisa antes de enviarlo si la contraseña no la cumple.',
      ],
      screenshot: {
        id: 'sign-up-form',
        alt: 'El formulario de registro con los campos Nombre de usuario, Correo, Contraseña y Confirmar la contraseña, la regla de la contraseña debajo de ella y el botón Registrarse.',
        caption: 'El formulario de registro. La regla de la contraseña está escrita debajo del campo.',
      },
    },
    {
      heading: 'Confirmar tu correo',
      paragraphs: [
        'Después de registrarte, la página dice **Revisa tu correo**. El correo contiene un enlace que funciona una sola vez, durante 24 horas.',
        'Abre el enlace. La página **Termina de crear tu cuenta** te pide la contraseña que acabas de elegir. Escríbela y pulsa **Crear mi cuenta**: tu cuenta se crea y tu dirección de correo ya queda confirmada.',
        '¿No te llega el correo? Revisa tu carpeta de spam y usa **Volver a enviar el correo** (una vez por minuto). Si escribiste mal la dirección, **Usar otro correo** te devuelve al formulario.',
      ],
    },
    {
      heading: 'Elegir cómo empezar',
      paragraphs: [
        'La primera vez que inicias sesión, **Te damos la bienvenida a Thoughty** te pregunta qué te trae por aquí:',
      ],
      steps: [
        '**Un diario**: elige una primera plantilla, o **Una página en blanco**, y pulsa **Empezar a escribir**. La plantilla pasa a ser la de tu diario predeterminado, así que cada nueva entrada empieza con ella.',
        '**La historia de mi vida**: abre las memorias guiadas.',
        '**Vengo de otra aplicación**: abre los importadores de Day One, Journey, las notas diarias de Obsidian o Logseq y Google Keep.',
        '**Omitir y abrir mi diario**: abre el diario tal como está.',
      ],
      screenshot: {
        id: 'welcome-page',
        alt: 'La página Te damos la bienvenida a Thoughty con tres opciones: Un diario, La historia de mi vida y Vengo de otra aplicación, y un enlace para omitirla.',
        caption: 'La página de bienvenida aparece una sola vez, la primera vez que inicias sesión.',
      },
    },
  ],
  tips: [
    'Las páginas de registro siguen el idioma y el tema de tu navegador. El selector **EN** / **FR** / **ES** de arriba cambia el idioma, y tu nueva cuenta lo conserva.',
    'Puedes cambiar la plantilla más adelante en **Gestionar diarios**.',
  ],
  limits: [
    'Por privacidad, la página dice lo mismo para cualquier dirección. Si la dirección ya tiene una cuenta, el correo le explica a su titular cómo iniciar sesión o restablecer la contraseña.',
    'Algunos servidores también ofrecen **Continuar con SSO** o un botón de Google. Solo aparecen donde el servidor está configurado para ellos.',
  ],
};

export default article;
