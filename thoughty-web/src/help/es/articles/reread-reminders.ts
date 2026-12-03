import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'reread-reminders',
  category: 'highlights-and-memories',
  title: 'Recordarte releer una entrada',
  summary: 'Elige un día, y la entrada te espera en Momentos destacados hasta que la hayas releído.',
  route: '/journal',
  related: ['highlights', 'time-capsules', 'read-like-a-book'],
  sections: [
    {
      heading: 'Poner un recordatorio',
      steps: [
        'En la entrada, pulsa **Más acciones** y luego **Recordarme releerla…**.',
        'Elige **Dentro de una semana**, **Dentro de un mes** o **Dentro de un año**, o cualquier día en **Día para releerla**.',
        'Pulsa **Recordármelo**. La entrada muestra ahora el día que elegiste, con un botón para quitar el recordatorio.',
      ],
      screenshot: {
        id: 'reread-reminder-dialog',
        alt: 'La ventana Recordarme releerla de la entrada Paseo junto al río, con Dentro de un mes elegido, el día dentro de un mes, y los botones Cancelar y Recordármelo.',
        caption: 'Un recordatorio para releer una entrada dentro de un mes.',
      },
    },
    {
      heading: 'Ese día',
      paragraphs: [
        'A partir de ese día, **Momentos destacados** muestra la entrada en **Pediste releer esto**, con el día que pediste. Se queda ahí hasta que pulsas **Ya la releí**, así que un recordatorio nunca se pierde mientras estás fuera.',
      ],
    },
  ],
  tips: [
    'Una entrada tiene un solo recordatorio. Elegir otro día lo reemplaza.',
  ],
  limits: [
    'El día puede ir de mañana hasta dentro de 50 años.',
    'Las cápsulas del tiempo selladas no pueden tener recordatorio.',
    'Momentos destacados muestra hasta 10 entradas para releer, primero las que más tiempo llevan esperando.',
  ],
};

export default article;
