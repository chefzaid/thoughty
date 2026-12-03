import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'open-tasks',
  category: 'writing',
  title: 'Llevar la cuenta de tus tareas',
  summary: 'Escribe tareas en tus entradas en Markdown, márcalas en el diario y ve en una sola página todas las tareas pendientes.',
  route: '/tasks',
  related: ['markdown', 'link-entries', 'shared-diaries', 'import-google-keep', 'privacy-blur'],
  sections: [
    {
      heading: 'Escribir una tarea',
      steps: [
        'Activa Markdown en el editor con **MD**.',
        'Empieza una línea con `- [ ]` y escribe la tarea, como `- [ ] Llamar al taller de bicis`.',
        'Guarda la entrada. En el diario, cada tarea es una casilla que puedes marcar sin abrir el editor.',
      ],
    },
    {
      heading: 'Ver todas las tareas pendientes',
      steps: [
        'Abre **Escritura** › **Tareas**.',
        'Elige un diario en las pestañas, o **Todos los diarios**. Las tareas pendientes de cada entrada aparecen bajo su fecha y su título, primero las entradas más recientes.',
        'Marca una tarea cuando esté hecha: también se marca en su entrada, y se queda en la página, hecha, hasta que te vas, para que puedas desmarcar enseguida un error.',
        '**Abrir la entrada** te lleva a la entrada en tu diario.',
      ],
      screenshot: {
        id: 'open-tasks',
        alt: 'La página de tareas pendientes: el aviso de la tarea Preparar el viaje a la costa marcada, el recuento de 2 tareas pendientes, luego Llamar al taller de bicis bajo Un comienzo tranquilo, y las tareas del Plan del fin de semana, la primera marcada y tachada, cada entrada con Abrir la entrada.',
        caption: 'Todas las tareas que quedan por hacer, agrupadas por entrada.',
      },
    },
  ],
  tips: [
    'Marcar una tarea es un cambio en su entrada, que queda en el historial de la entrada como cualquier otro.',
    'Las entradas archivadas también cuentan: sus tareas siguen pendientes.',
    'En un diario compartido, cualquier miembro puede marcar cualquier tarea.',
  ],
  limits: [
    'Solo las entradas en Markdown tienen tareas. Se dejan fuera las líneas de un bloque de código, las cápsulas del tiempo selladas y la papelera.',
    'La página muestra 50 tareas a la vez, con **Siguiente** y **Anterior**.',
    'Si la entrada cambió en otro dispositivo desde que se abrió la página, la marca se rechaza y la lista se vuelve a leer, así que nunca se marca la línea equivocada.',
    'El modo tranquilo oculta el recuento de tareas pendientes.',
  ],
};

export default article;
