import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'quick-capture',
  category: 'writing',
  title: 'Apuntar una nota rápida desde cualquier página',
  summary: 'Atrapa una idea en una caja pequeña sobre la página en la que estás, guardada como entrada privada de hoy.',
  route: '/journal',
  related: ['the-menu', 'composer', 'first-entry', 'auto-tag', 'install-thoughty'],
  sections: [
    {
      heading: 'Escribir una nota rápida',
      steps: [
        'Pulsa **Captura rápida** (el rayo del menú), o `Ctrl+Shift+Espacio` desde cualquier página, incluso mientras escribes (`Cmd+Shift+Espacio` en un Mac).',
        'Escribe. `Intro` empieza una línea nueva, y la caja crece con tu texto.',
        'Pulsa **Guardar**, o `Ctrl+Intro` (`Cmd+Intro` en un Mac).',
      ],
      paragraphs: [
        'La nota se guarda como entrada privada con la fecha de hoy en tu diario predeterminado, y te quedas donde estabas. Un mensaje dice **Guardada como entrada privada de hoy.**, con **Ver la entrada** para abrirla.',
      ],
      screenshot: {
        id: 'quick-capture',
        alt: 'La caja Captura rápida sobre el diario, con una nota de dos líneas, la línea que indica que la nota se guarda como entrada privada de hoy en el diario predeterminado, la indicación Intro añade una línea · Ctrl+Intro guarda, y los botones Cancelar, Abrir completo y Guardar.',
        caption: 'Una nota atrapada al vuelo, sobre cualquier página en la que estés.',
      },
    },
    {
      heading: 'Anotar un valor o un elemento de registro',
      steps: [
        'Con el Seguimiento vital activado, abre la captura rápida y elige **Valor** o **Elemento de registro** en **Qué anotar**.',
        'Para un valor, elige el **Indicador**: el valor es para su periodo en curso, este mes para uno mensual. Escribe el **Valor** como en su cuadrícula: una puntuación, `7:30`, sí o no, `n/a`, o `4 | gripe` con una marca.',
        'Para un elemento de registro, elige el **Registro** y ponle un **Título** al elemento: se guarda como hecho hoy, y añades sus demás campos en la página del ámbito.',
        'Pulsa **Guardar**. El mensaje que aparece abre el ámbito.',
      ],
      paragraphs: [
        'Los indicadores que se ofrecen son los que pide el repaso, cada uno en su periodo en curso. Cada vez que se abre, la captura rápida empieza en la nota.',
      ],
    },
    {
      heading: '¿Necesitas más espacio?',
      paragraphs: [
        '**Abrir completo** lleva tu nota al editor del diario, después de lo que ya hubiera en él, para que puedas añadir un título, etiquetas, un estado de ánimo o archivos antes de guardar.',
      ],
    },
  ],
  tips: [
    'Cerrar la caja con **Cancelar**, `Esc` o un clic fuera conserva lo que escribiste para la próxima vez que la abras.',
    'Con el etiquetado automático activado (**Perfil** › **Configuración de la IA** › **Límite de etiquetas automáticas**), la nota recibe sus etiquetas de la IA; si no, se guarda sin etiquetas.',
  ],
  limits: [
    'Una nota rápida es texto sin formato, sin título, hora ni estado de ánimo. Si no se puede guardar, la caja sigue abierta con tu texto y el motivo.',
    'La captura rápida no se abre sobre el modo concentración ni sobre otra ventana.',
  ],
};

export default article;
