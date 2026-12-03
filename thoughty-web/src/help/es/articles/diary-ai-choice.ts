import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'diary-ai-choice',
  category: 'ai',
  title: 'Mantener un diario lejos de la IA',
  summary: 'Elige, diario por diario, si la IA puede leerlo, si debe preguntarte antes o si solo usa tu propio modelo.',
  route: '/diaries',
  related: ['diaries', 'own-model', 'ai-overview', 'ai-chat', 'ai-not-available'],
  sections: [
    {
      heading: 'Elegir el ajuste de IA de un diario',
      steps: [
        'Abre **Datos** › **Gestionar diarios**.',
        'Pulsa **Editar** (el lápiz) en el diario, o empieza uno nuevo.',
        'Elige su opción de **IA**: **Activada**, **Desactivada**, **Preguntar cada vez** o **Solo mi propio modelo**.',
        'Pulsa **Guardar**. La tarjeta del diario dice entonces lo que significa su opción.',
      ],
    },
    {
      heading: 'Lo que hace cada opción',
      paragraphs: [
        '**Activada**, la predeterminada: las funciones de IA pueden leer el diario cuando las usas.',
        '**Desactivada**: ninguna función de IA lee sus entradas, sus etiquetas ni sus grabaciones. Los botones de IA desaparecen de su editor y de sus entradas, y las funciones que leen todo tu diario lo dejan fuera.',
        '**Preguntar cada vez**: una acción de IA sobre una entrada o un borrador muestra primero exactamente lo que se enviaría y a qué modelo, y no envía nada hasta que pulsas **Enviar**. En un chat, se muestra cada mensaje. Las funciones que leen muchas entradas a la vez dejan fuera el diario, ya que no tienen un único texto que mostrarte.',
        '**Solo mi propio modelo**: la IA del diario va desde tu navegador a un servidor de modelos que tú gestionas, y la IA de Thoughty nunca lo lee. Consulta el artículo sobre tu propio modelo.',
      ],
      screenshot: {
        id: 'ai-consent-dialog',
        alt: 'La ventana ¿Enviar esto a la IA? con el borrador sobre un día largo en el trabajo y la vuelta a casa junto al río, una línea que indica que va a OpenRouter para el modelo openai/gpt-4o-mini, y los botones Cancelar y Enviar.',
        caption: 'Un diario que pregunta cada vez: el texto exacto, y adónde iría.',
      },
    },
  ],
  tips: [
    'Con **Todos los diarios** a la vista, las funciones que leen tu diario indican cuándo se dejaron fuera diarios por su opción de IA.',
    'Una entrada que mueves a otro diario sigue la opción de ese diario.',
  ],
  limits: [
    'El servidor también comprueba la opción, y rechaza una petición de IA sobre una entrada de un diario que mantiene fuera la IA.',
    'Decide lo que la IA puede leer. No cifra nada: usa un bloqueo con PIN para ocultar entradas a la vista.',
  ],
};

export default article;
