import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'entry-summary',
  category: 'ai',
  title: 'Resumir una entrada larga',
  summary: 'Obtén un resumen breve de una entrada, y di qué destacar o qué dejar de lado.',
  route: '/journal',
  related: ['ai-chat', 'ai-overview', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Resumir una entrada',
      steps: [
        'En la entrada, abre **Más acciones** y elige **Resumir la entrada**.',
        'Si quieres, escribe en **Destacar** lo que el resumen debe resaltar, y en **Omitir** lo que debe saltarse, como los nombres.',
        'Pulsa **Generar el resumen**.',
      ],
      paragraphs: [
        'El resumen aparece en la ventana. **Copiar el resumen** lo copia, y **Volver a generar** escribe otro con las mismas opciones. La entrada no cambia.',
      ],
    },
  ],
  tips: [
    '**Omitir** viene bien antes de compartir un resumen de algo personal.',
  ],
  limits: [
    'Solo se envía esa entrada, con lo que escribiste en **Destacar** y **Omitir**.',
    'Las entradas de un diario cuya **IA** está **Desactivada** no tienen **Resumir la entrada**. Con **Preguntar cada vez**, la ventana muestra primero lo que se enviaría.',
  ],
};

export default article;
