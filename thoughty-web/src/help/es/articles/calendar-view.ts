import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'calendar-view',
  category: 'search-and-filters',
  title: 'Ver tu diario como un calendario',
  summary: 'Cambia el diario a una cuadrícula del mes, pasa de un mes a otro y abre un día o una entrada.',
  route: '/journal',
  related: ['filters', 'read-like-a-book', 'saved-searches'],
  sections: [
    {
      heading: 'Pasar al calendario',
      steps: [
        'En **Escritura** › **Diario**, pulsa **Calendario** encima de tus entradas. **Lista** te devuelve a la lista.',
        'Cada día nombra hasta tres entradas, con su hora y un emoji de estado de ánimo cuando lo tienen, y cuenta las demás (`+2`).',
        'Muévete con las flechas, el menú del año o **Hoy**.',
      ],
      screenshot: {
        id: 'journal-calendar',
        alt: 'El calendario de mayo de 2026, con las semanas empezando en lunes, el título de una entrada en varios días, un candado el día 11 por una cápsula del tiempo sellada y hoy, el 14, marcado en azul.',
        caption: 'Un mes de entradas. Hoy está marcado en azul.',
      },
    },
    {
      heading: 'Abrir un día o una entrada',
      paragraphs: [
        'Haz clic en un día para ver sus entradas en la lista, conservando los demás filtros. Haz clic en una entrada para abrirla en la lista.',
        '**Leer este mes** abre las entradas del mes en el lector, como un libro.',
      ],
    },
  ],
  tips: [
    'El calendario sigue el diario y todos los filtros, así que una etiqueta o un estado de ánimo te muestran los días en los que aparecen.',
    'Con el teclado, las flechas se mueven entre los días, `Re Pág` y `Av Pág` cambian de mes, e `Intro` muestra el día.',
    'La dirección guarda el mes, así que puedes guardarla en marcadores.',
  ],
  limits: [
    'En un teléfono, los días muestran puntos en lugar de títulos.',
    'Las entradas de la papelera nunca aparecen. Una cápsula del tiempo sellada solo se muestra como un candado.',
    'Las entradas que escriben otros miembros en un diario compartido contigo también aparecen, pero nunca sus entradas bloqueadas ni sus cápsulas del tiempo selladas.',
  ],
};

export default article;
