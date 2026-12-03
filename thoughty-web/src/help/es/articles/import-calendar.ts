import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-calendar',
  category: 'import-and-export',
  title: 'Importar tu calendario',
  summary: 'Ve los eventos de cada día junto a lo que escribes, para recordar lo que pasó.',
  route: '/import-export?section=import',
  related: ['composer', 'calendar-view', 'import-files'],
  sections: [
    {
      heading: 'Importar un archivo de calendario',
      steps: [
        'Exporta tu calendario como archivo `.ics` desde Google Calendar, Apple Calendar u Outlook.',
        'Abre **Datos** › **Importar/Exportar** y pulsa **Importar**.',
        'En **Calendario**, pulsa **Elegir un archivo de calendario (.ics)**. Thoughty dice cuántos eventos importó.',
      ],
    },
    {
      heading: 'Ver tus eventos',
      paragraphs: [
        'El editor muestra **En tu calendario** los eventos del día sobre el que escribes. **Escribir sobre esto**, junto a uno, añade a tu entrada una pregunta sobre él.',
        'El diario muestra los mismos eventos bajo la fecha de cada día, de tres en tres.',
      ],
    },
  ],
  tips: [
    'Volver a importar el mismo archivo actualiza sus eventos. Los eventos que se repiten aparecen en cada día en que caen.',
    '**Quitar los eventos importados** los quita todos, después de que lo confirmes. Tus entradas se quedan como están.',
  ],
  limits: [
    'Un archivo puede ocupar hasta 5 MB, y puedes guardar hasta 10 000 eventos.',
    'Los eventos que se repiten dentro de un mismo día, o por número de semana, no se pueden leer y se dejan fuera; Thoughty dice cuántos.',
  ],
};

export default article;
