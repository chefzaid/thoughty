import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'dictation',
  category: 'writing',
  title: 'Dictar en lugar de escribir',
  summary: 'Habla, y tus palabras se escriben donde está el cursor.',
  route: '/journal',
  related: ['composer', 'focus-mode', 'attachments', 'own-model'],
  sections: [
    {
      heading: 'Empezar a dictar',
      steps: [
        'Haz clic en el texto donde deben ir las palabras.',
        'Pulsa **Dictar** (el micrófono), junto al botón del modo concentración.',
        'La primera vez, una nota breve explica adónde va tu voz. Pulsa **Empezar a dictar**.',
        'Habla. Tus palabras aparecen en el cursor. Las palabras que aún se están reconociendo se ven en gris debajo del campo.',
        'Pulsa **Dictar** otra vez, o `Esc`, para parar.',
      ],
      screenshot: {
        id: 'dictation-notice',
        alt: 'La nota que aparece antes del primer dictado, que explica que el navegador convierte la voz en texto y puede enviar el audio a su fabricante, con los botones Empezar a dictar y Cancelar.',
        caption: 'La nota que aparece antes de tu primer dictado en un navegador.',
      },
    },
    {
      heading: 'Dónde funciona',
      paragraphs: [
        'El dictado está en el editor, en el editor de entradas y en el modo concentración, en texto sin formato y en Markdown.',
        'Escucha en el idioma de la aplicación: inglés, francés o español.',
      ],
    },
  ],
  tips: [
    'Selecciona un texto antes de dictar para reemplazarlo.',
    'El dictado nunca empieza solo. El navegador puede pararlo tras un silencio: pulsa **Dictar** para seguir.',
  ],
  limits: [
    'El dictado usa el reconocimiento de voz de tu propio navegador. Funciona en Chrome, Edge y Safari, no en Firefox; el botón no se muestra donde no puede funcionar.',
    'No necesita clave de IA y no envía nada a Thoughty, pero el navegador puede enviar el audio al servicio de voz de su fabricante (Chrome lo envía a Google).',
    'Si se deniega el micrófono, permítelo para este sitio en los ajustes de tu navegador.',
  ],
};

export default article;
