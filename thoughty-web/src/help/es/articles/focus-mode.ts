import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'focus-mode',
  category: 'writing',
  title: 'Escribir en modo concentración',
  summary: 'Un editor a pantalla completa sin nada alrededor, con un recuento de palabras y un temporizador opcional.',
  route: '/journal',
  related: ['composer', 'dictation', 'first-entry'],
  sections: [
    {
      heading: 'Abrir y cerrar el modo concentración',
      steps: [
        'En el editor, pulsa **Escribir en modo concentración** (el cuadrado de cuatro esquinas), o pulsa `Ctrl+Shift+F`.',
        'Escribe. La línea en la que estás se queda en el centro de la pantalla.',
        'Pulsa **Listo**, `Esc` o `Ctrl+Shift+F` para volver. Tu texto se queda en el editor, listo para guardar.',
      ],
      screenshot: {
        id: 'focus-mode',
        alt: 'El modo concentración: una gran zona de escritura con el texto de la entrada, y una barra fina arriba con el recuento de palabras, el objetivo de la sesión y el menú del sprint cronometrado.',
        caption: 'El modo concentración, con el recuento de palabras y el temporizador del sprint arriba.',
      },
    },
    {
      heading: 'Fijar un objetivo o un temporizador',
      steps: [
        '**Objetivo de la sesión en palabras**: escribe un número para ver cómo avanzas hacia él.',
        '**Sprint cronometrado**: elige 5, 10 o 15 minutos. Una cuenta atrás discreta corre junto al recuento de palabras.',
      ],
      paragraphs: [
        'Cuando se acaba el tiempo, una nota tranquila muestra cuántas palabras escribiste, con **Seguir** y **Terminar aquí**. No hay sonido ni notificación.',
      ],
    },
  ],
  tips: [
    'El modo concentración también se abre desde el editor de entradas, para reescribir una entrada sin distracciones.',
    'El navegador recuerda la duración de sprint que elegiste. **Desactivado** la olvida.',
  ],
  limits: [
    'Con el modo tranquilo activado (**Perfil** › **Apariencia**), el recuento de palabras y el objetivo se ocultan. El temporizador se queda.',
  ],
};

export default article;
