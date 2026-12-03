import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'highlights',
  category: 'highlights-and-memories',
  title: 'Lo que te muestra Momentos destacados',
  summary: 'Un solo lugar para lo que merece releerse hoy: cápsulas del tiempo abiertas, cumpleaños, recordatorios, tu semana y entradas antiguas.',
  route: '/journal',
  related: ['on-this-day', 'time-capsules', 'reread-reminders', 'read-like-a-book'],
  sections: [
    {
      heading: 'Abrir Momentos destacados',
      steps: [
        'En **Escritura** › **Diario**, pulsa **Momentos destacados** en las herramientas del diario.',
        'Haz clic en cualquier entrada para abrirla en tu diario.',
        'Pulsa **Cerrar** o `Esc` para volver.',
      ],
      screenshot: {
        id: 'highlights-dialog',
        alt: 'La ventana Momentos destacados con una cápsula del tiempo abierta, escrita hace un año, luego el cumpleaños de Sam con la última entrada sobre Sam, y luego una entrada en Pediste releer esto con su botón Ya la releí.',
        caption: 'Momentos destacados en un día ajetreado: una cápsula recién abierta, un cumpleaños y una entrada para releer.',
      },
    },
    {
      heading: 'Lo que contiene, en orden',
      steps: [
        '**Cápsulas del tiempo abiertas**: tus cápsulas que se abrieron en los últimos siete días.',
        '**Cumpleaños y aniversarios**: las personas cuyo día es hoy, con la última entrada sobre ellas.',
        '**Es momento de retomar el contacto**: las personas con las que querías seguir en contacto. **Contactada hoy** las quita de la lista.',
        '**Pediste releer esto**: las entradas cuyo día para releer ha llegado. **Ya la releí** quita una.',
        '**Tu semana**: **Reflexionar sobre mi semana** le pide a la IA los temas de tus últimos siete días y una pregunta para la semana que empieza.',
        '**Pensamiento al azar**: una entrada elegida para ti. **Otro al azar** elige otra.',
        '**Un día como hoy**: lo que escribiste este mismo día en años anteriores.',
      ],
    },
  ],
  tips: [
    'Momentos destacados sigue el diario en el que estás. Elige **Todos los diarios** para verlo todo.',
    '**Pensamiento al azar** y **Un día como hoy** incluyen las entradas de los diarios compartidos contigo, y cada una muestra quién la escribió; al hacer clic en una, se abre en su diario compartido.',
    'Los cumpleaños y los recordatorios para retomar el contacto vienen de **Social** › **Personas**, donde los fijas para cada persona.',
  ],
  limits: [
    'Cada parte solo aparece cuando tiene algo. Las cápsulas del tiempo selladas nunca aparecen.',
    '**Tu semana** usa IA, así que solo aparece mientras la IA está activada.',
    'Los días van según tu propio reloj, así que la fecha es correcta estés donde estés.',
  ],
};

export default article;
