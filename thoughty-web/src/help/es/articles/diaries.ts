import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'diaries',
  category: 'diaries-and-tags',
  title: 'Llevar diarios separados',
  summary: 'Crea un diario para cada parte de tu vida, cada uno con su nombre, su emoji, su color y sus ajustes.',
  route: '/diaries',
  related: ['move-to-diary', 'tags', 'first-entry', 'writing-goals', 'diary-ai-choice', 'pin-lock', 'writing-reminder-email', 'shared-diaries'],
  sections: [
    {
      heading: 'Crear un diario',
      steps: [
        'Abre **Datos** › **Gestionar diarios**, o pulsa **Gestionar diarios** (el engranaje) al final de las pestañas de diarios.',
        'En **Nuevo diario**, elige un emoji y escribe un **Nombre del diario**.',
        'Elige un **Color**, y si las entradas nuevas son **Privado** o **Público** de forma predeterminada.',
        'Si quieres, fija un **Objetivo de escritura**, una **Plantilla predeterminada** y la opción de **IA**.',
        'Pulsa **Crear el diario**.',
      ],
      screenshot: {
        id: 'diaries-page',
        alt: 'La página Gestionar diarios con el formulario Nuevo diario arriba y una lista de tres diarios debajo, con Personal marcado como diario predeterminado.',
        caption: 'Gestionar diarios: el formulario para un diario nuevo y, debajo, tus diarios.',
      },
    },
    {
      heading: 'Cambiar de diario',
      paragraphs: [
        'Las pestañas de encima del editor muestran un diario cada vez, o **Todos los diarios**. El diario que eliges decide adónde va una entrada nueva y qué muestran el diario, las estadísticas, los libros y las exportaciones.',
        'Con **Todos los diarios** seleccionado, una entrada nueva va a tu diario predeterminado.',
      ],
    },
    {
      heading: 'Cambiar, reordenar o eliminar un diario',
      steps: [
        '**Editar** (el lápiz) cambia su nombre, su emoji, su color y sus ajustes.',
        '**Establecer como predeterminado** (la estrella) lo convierte en tu diario predeterminado.',
        'Arrastra un diario por su asa para cambiar el orden de las pestañas.',
        '**Eliminar** (la papelera) pregunta qué pasa con sus entradas: moverlas a tu diario predeterminado o mandarlas a la papelera. Las entradas que también se muestran en otros diarios pueden quedarse allí. Consulta Mostrar una entrada en varios diarios.',
      ],
    },
  ],
  tips: [
    'Una **Plantilla predeterminada** hace que cada entrada nueva del diario empiece con una plantilla, mientras el editor está vacío.',
    'La opción de **IA** puede mantener un diario lejos de todas las funciones de IA: **Activada**, **Desactivada**, **Preguntar cada vez** o **Solo mi propio modelo**.',
    'Para escribir un diario con otros escritores, pulsa **Compartir** en él: consulta Escribir un diario en compañía.',
  ],
  limits: [
    'Dos diarios no pueden tener el mismo nombre, aunque cambien las mayúsculas.',
    'Tu diario predeterminado no se puede eliminar. Haz antes que otro diario sea el predeterminado.',
  ],
};

export default article;
