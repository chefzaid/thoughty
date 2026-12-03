import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'markdown',
  category: 'writing',
  title: 'Dar formato con Markdown',
  summary: 'Activa Markdown para tener títulos, listas, enlaces, listas de tareas e imágenes en tu texto.',
  route: '/journal',
  related: ['composer', 'attachments', 'editing-and-history', 'open-tasks'],
  sections: [
    {
      heading: 'Activarlo',
      steps: [
        'En el editor, pulsa **MD**. Su descripción dice **Markdown activado** una vez activado.',
        'Aparece una barra de herramientas encima del texto. Úsala, o escribe el Markdown tú mismo.',
        'Pulsa **MD** otra vez para volver al texto sin formato.',
      ],
      paragraphs: [
        'Cada entrada conserva su propio formato, así que puedes mezclar entradas sin formato y en Markdown.',
      ],
      screenshot: {
        id: 'markdown-editor',
        alt: 'El editor en modo Markdown, con la barra de formato encima de un texto que tiene un título, una lista y una lista de tareas, y la vista previa al lado.',
        caption: 'El editor de Markdown con «Escribir junto a la vista previa» activado: el texto a la izquierda y cómo se verá a la derecha.',
      },
    },
    {
      heading: 'Lo que puedes escribir',
      steps: [
        '`**negrita**` y `*cursiva*`, o selecciona el texto y pulsa `Ctrl+B` o `Ctrl+I`.',
        '`# Título` para un título, `- ` para una lista, `1. ` para una lista numerada.',
        '`- [ ] Llamar al taller de bicis` para una tarea. En el diario, puedes marcarla sin abrir la entrada.',
        '`[un enlace](https://example.com)` para un enlace, y `> ` para una cita.',
      ],
    },
    {
      heading: 'Vista previa',
      paragraphs: [
        'Empiezas sin la vista previa. Los botones del extremo derecho de la barra lo cambian: **Escribir sin la vista previa**, **Escribir junto a la vista previa** o **Mostrar solo la vista previa**.',
      ],
    },
  ],
  tips: [
    'Las tareas pendientes de todas tus entradas en Markdown, y de las de los diarios compartidos contigo, aparecen en **Escritura** › **Tareas**.',
    'Con imágenes adjuntas, el botón **Insertar una de las imágenes adjuntas** de la barra coloca una dentro de tu texto.',
  ],
  limits: [
    'El editor se carga la primera vez que activas Markdown. Mientras no está listo, un campo sencillo ocupa su lugar y conserva lo que escribes.',
    'No se muestran imágenes de otros sitios web: solo se pueden colocar en el texto las imágenes adjuntas a la entrada.',
  ],
};

export default article;
