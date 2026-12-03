import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'access-tokens',
  category: 'privacy-and-account',
  title: 'Dar acceso a tus propios scripts con un token de acceso',
  summary: 'Crea un token para que tus scripts, los Atajos de iOS o Zapier puedan escribir o leer entradas, sin tu contraseña.',
  route: '/profile',
  related: ['account-activity', 'active-sessions', 'delete-account', 'what-is-encrypted'],
  sections: [
    {
      heading: 'Crear un token',
      steps: [
        'Abre **Perfil** y busca **Tokens de acceso**.',
        'En **Nuevo token de acceso**, ponle un **Nombre** y marca lo que puede hacer: **Escribir nuevas entradas**, **Leer entradas** o las dos cosas.',
        'Elige cuándo **Caduca**: en 30 días, en 90 días, en un año o **Nunca**.',
        'Pulsa **Crear token** y luego **Copiar**. Es la única vez que se muestra el token: guárdalo en un lugar seguro, como tu gestor de contraseñas, y pulsa **Listo**.',
      ],
    },
    {
      heading: 'Lo que puede hacer un token',
      paragraphs: [
        'Un token solo abre la pequeña API pública de Thoughty: escribir una entrada privada, listar tus entradas y listar tus diarios. Envíalo como `Authorization: Bearer` seguido del token; la sección de tu perfil da la dirección.',
        'La lista muestra luego el nombre de cada token, sus primeros caracteres, lo que puede hacer, y cuándo se creó, cuándo se usó por última vez y cuándo caduca.',
      ],
    },
    {
      heading: 'Revocar un token',
      paragraphs: [
        'Pulsa **Revocar** a su lado y confírmalo. Deja de funcionar en el acto; lo que lo usaba necesita un token nuevo.',
      ],
    },
  ],
  limits: [
    'Puedes tener hasta 10 tokens.',
    'Un token nunca desbloquea nada: las entradas bloqueadas y selladas llegan sin su texto.',
    'La creación y la revocación de tokens aparecen en la actividad de tu cuenta. Eliminar tu cuenta los revoca todos.',
  ],
};

export default article;
