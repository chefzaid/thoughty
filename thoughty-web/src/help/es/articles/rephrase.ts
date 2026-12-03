import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'rephrase',
  category: 'ai',
  title: 'Reformular un borrador o una entrada',
  summary: 'Corrige la gramática, pule el estilo o reescribe un texto con IA, y quédate con la última palabra.',
  route: '/journal',
  related: ['auto-tag', 'editing-and-history', 'composer', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Corregir un borrador antes de guardar',
      steps: [
        'Escribe en el editor y pulsa **Reformular**.',
        'Tu borrador se reemplaza por el texto corregido. Conserva tus palabras y solo corrige la gramática y la forma.',
      ],
      paragraphs: [
        'Si no había nada que corregir, el editor lo dice y deja tu texto como estaba.',
      ],
    },
    {
      heading: 'Reformular una entrada guardada',
      steps: [
        'En la entrada, pulsa **Reformular la entrada** (los destellos).',
        'Elige **Solo gramática y forma**, **Pequeñas mejoras de estilo** o **Reescritura completa**.',
        'La entrada se abre en el editor con el texto nuevo. Léelo, cambia lo que quieras y guárdala, o cancela para dejar la entrada como estaba.',
      ],
    },
    {
      heading: 'Reformular varias entradas a la vez',
      steps: [
        'Pulsa **Seleccionar** encima de la lista del diario y marca las entradas.',
        'Pulsa **Reformular** en la barra que aparece y elige cuánto cambiar.',
        'Las entradas se reescriben y se guardan. Un aviso cuenta luego las entradas cambiadas, las que se quedaron como estaban y las que no se reformularon.',
      ],
    },
  ],
  tips: [
    'Cada cambio guardado conserva el texto anterior en el historial de la entrada, así que siempre puedes volver atrás.',
  ],
  limits: [
    'Para reformular hace falta antes algo de texto.',
    'Las entradas de un diario cuya **IA** está **Desactivada** no tienen **Reformular la entrada**, y una reformulación en bloque las deja sin cambios. Con **Preguntar cada vez**, ves el texto antes de que se envíe, y una reformulación en bloque se las salta.',
  ],
};

export default article;
