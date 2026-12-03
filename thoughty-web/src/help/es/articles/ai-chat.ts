import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-chat',
  category: 'ai',
  title: 'Hablar de tus entradas con la IA',
  summary: 'Habla de una entrada con la IA y vuelve al chat más tarde, comparte ese chat bajo la entrada, o pregunta por muchas entradas a la vez.',
  route: '/journal',
  related: ['entry-summary', 'meaning-search', 'filters', 'diary-ai-choice', 'entry-visibility', 'likes-and-comments'],
  sections: [
    {
      heading: 'Hablar de una entrada',
      steps: [
        'En la entrada, pulsa **Hablar de esta entrada** (el bocadillo) y luego **Con la IA**. Cuando el uso compartido está desactivado, el botón abre el chat directamente.',
        'Pregunta algo en **Mensaje para la IA**, como qué destaca, y pulsa `Intro`.',
        'Cierra la ventana cuando termines. El chat se guarda con la entrada y se abre donde lo dejaste la próxima vez.',
      ],
      screenshot: {
        id: 'ai-entry-chat',
        alt: 'La ventana Chat con la IA con la entrada Paseo junto al río arriba, una pregunta sobre por qué el paseo sentó tan bien, y la respuesta de la IA sobre ir más despacio y la luz sobre el agua.',
        caption: 'Un chat sobre una entrada, guardado con ella.',
      },
      paragraphs: [
        '**Exportar el chat** descarga la entrada y toda la conversación como un archivo de texto, en tu idioma.',
      ],
    },
    {
      heading: 'Compartir un chat bajo su entrada',
      steps: [
        'Haz pública la entrada, o compártela con personas seleccionadas.',
        'Abre su chat y pulsa **Compartir bajo la entrada**, debajo de la entrada que aparece arriba del chat.',
        'Los lectores de la entrada ven ahora **Chat con la IA compartido** debajo de ella en su feed. Abre una copia de solo lectura del chat, a la que pueden dar me gusta y comentar.',
      ],
      screenshot: {
        id: 'ai-chat-shared',
        alt: 'La ventana Chat con la IA compartido por maya: una nota que indica que es una copia de solo lectura compartida el 14 de mayo de 2026, la pregunta de maya sobre el vendedor de cerezas, la respuesta de la IA sobre los pequeños rituales, 3 me gusta, el botón Reportar este chat con la IA y un comentario de sam encima del campo Escribe un comentario.',
        caption: 'Un chat que maya compartió bajo su entrada, tal como lo ven sus lectores.',
      },
      paragraphs: [
        'Los lectores ven el chat tal como estaba cuando lo compartiste. Lo que le envías a la IA después se queda contigo hasta que pulsas **Actualizar la copia compartida**; los me gusta y los comentarios se quedan.',
        'El chat compartido tiene exactamente los lectores de la entrada. En cuanto la entrada vuelve a ser privada, va a la papelera o la oculta la moderación, el chat desaparece al momento para todos los demás; vuelve si compartes la entrada de nuevo.',
        '**Dejar de compartir** lo retira para siempre, con sus me gusta y sus comentarios, después de que confirmes. La campana te avisa de sus me gusta y sus comentarios.',
      ],
    },
    {
      heading: 'Hablar de las entradas que estás viendo',
      steps: [
        'En el diario, pon el diario, la búsqueda y los filtros que quieras, como una etiqueta o una etapa de la vida.',
        'Pulsa **Conversar** en las herramientas del diario, junto a **Leer**.',
        'Si quieres, acótalo en **Solo las entradas con fecha**, **Desde** un día **Hasta** otro.',
        'Pregunta por temas, cambios o patrones. Cada respuesta dice cuántas entradas leyó y muestra las **Entradas citadas**, que se abren en el lector.',
      ],
      paragraphs: [
        'Esta conversación no se guarda: dura mientras el diario siga abierto con los mismos filtros. **Nueva conversación** empieza de nuevo y te deja cambiar las fechas.',
      ],
    },
  ],
  limits: [
    'El chat de una entrada envía la entrada y la conversación hasta ese momento. **Conversar** envía hasta tus 50 entradas más recientes que coinciden, cada una recortada a 1500 caracteres.',
    'Las cápsulas del tiempo selladas, la papelera y las entradas bloqueadas (salvo que estén desbloqueadas) nunca se leen.',
    'Un chat en un diario con **Solo mi propio modelo** se guarda en tu navegador, así que no se puede compartir.',
    'Ninguno de los dos se ofrece en un diario cuya **IA** está **Desactivada**. **Conversar** también deja fuera los diarios en **Preguntar cada vez** o **Solo mi propio modelo**, y un chat en un diario que pregunta muestra cada mensaje antes de enviarlo.',
  ],
};

export default article;
