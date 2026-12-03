import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'time-capsules',
  category: 'highlights-and-memories',
  title: 'Escribir a tu yo del futuro con una cápsula del tiempo',
  summary: 'Sella una entrada hasta el día que elijas. Se queda oculta, incluso para ti, hasta que se abre.',
  route: '/journal',
  related: ['highlights', 'composer', 'reread-reminders'],
  sections: [
    {
      heading: 'Sellar una entrada',
      steps: [
        'Escribe una entrada nueva en el editor, con su texto y una etiqueta.',
        'Marca **Sellar como cápsula del tiempo** debajo del texto.',
        'Elige el día en que **Se abre el**, dentro de un año salvo que lo cambies, y la hora a la que **Se abre a las**.',
        'Pulsa **Guardar**.',
      ],
      screenshot: {
        id: 'time-capsule-composer',
        alt: 'La casilla Sellar como cápsula del tiempo marcada, con Se abre el fijado dentro de un año, Se abre a las fijado a las 09:00, y la nota que indica que la entrada se queda oculta y privada hasta entonces.',
        caption: 'Sellar una entrada durante un año. Se abre a las 9:00 en tu zona horaria.',
      },
    },
    {
      heading: 'Mientras está sellada',
      paragraphs: [
        'Tu diario muestra una tarjeta con el día y la hora en que se abre. Su título, su texto, sus etiquetas, su estado de ánimo y sus archivos se quedan ocultos, incluso para ti, y la búsqueda, los filtros, Momentos destacados y los libros la dejan fuera.',
      ],
      screenshot: {
        id: 'time-capsule-sealed-card',
        alt: 'Una cápsula del tiempo sellada en el diario: Cápsula del tiempo, Personal, Sellada hasta el 11 de mayo de 2027 a las 9:00, con los botones Abrir antes de tiempo y Eliminar.',
        caption: 'Una cápsula sellada solo deja a la vista su día de apertura.',
      },
    },
    {
      heading: 'Cuando se abre',
      paragraphs: [
        'Ese día, a esa hora, la cápsula se abre y se te envía por correo una vez. Durante siete días, Momentos destacados la muestra primero, en **Cápsulas del tiempo abiertas**, con el día en que la sellaste.',
        '¿No puedes esperar? **Abrir antes de tiempo** en la tarjeta la abre al momento, después de que confirmes con **Abrir ahora**. En ese caso no se envía ningún correo.',
      ],
    },
  ],
  tips: [
    '**Elige una plantilla** › **Carta a mi yo del futuro** empieza una carta y marca el sellado por ti, con un año de plazo.',
  ],
  limits: [
    'El día puede ir de mañana hasta dentro de 50 años.',
    'Una cápsula se queda privada y no se puede editar mientras está sellada.',
    'Una cápsula en la papelera sigue sellada, y se abre una vez que la restauras.',
  ],
};

export default article;
