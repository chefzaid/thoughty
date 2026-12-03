import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'privacy-blur',
  category: 'privacy-and-account',
  title: 'Desenfocar el texto de las entradas cuando hay alguien cerca',
  summary: 'Desenfoca a la vez todo el texto de las entradas en pantalla con un botón o un atajo, y vuelve a mostrarlo igual de rápido.',
  route: '/journal',
  related: ['pin-lock', 'the-menu', 'focus-mode', 'sign-in'],
  sections: [
    {
      heading: 'Desenfocar y mostrar',
      steps: [
        'Pulsa el botón del ojo junto a tu perfil en el menú (**Desenfocar el texto de las entradas**), o `Ctrl+Shift+E` (`Cmd+Shift+E` en un Mac) desde cualquier página, incluso mientras escribes.',
        'Vuelve a pulsarlo para mostrar el texto.',
      ],
      screenshot: {
        id: 'privacy-blur',
        alt: 'Una tarjeta de entrada con la hora, el estado de ánimo, la etiqueta y el título legibles y el texto desenfocado.',
        caption: 'Los títulos, las fechas y las etiquetas siguen legibles; el texto se desenfoca.',
      },
    },
    {
      heading: 'Lo que abarca',
      paragraphs: [
        'Todo el texto de las entradas en pantalla: el diario y los resultados de búsqueda, los Momentos destacados, el lector, las palabras más usadas de las Estadísticas, el feed, la papelera, el chat y los resúmenes de la IA, la vista previa del libro y los campos en los que escribes, donde solo se desenfocan las letras.',
      ],
    },
  ],
  tips: [
    'Empieza desactivado cada vez que abres Thoughty, y se mantiene mientras pasas de una página a otra.',
    'Con entradas bloqueadas, volver a mostrar el texto pide tu PIN.',
  ],
  limits: [
    'Solo oculta el texto a quien mira tu pantalla: la impresión nunca se desenfoca, y los lectores de pantalla siguen leyendo el texto.',
  ],
};

export default article;
