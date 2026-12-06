import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'time-and-calendar',
  category: 'privacy-and-account',
  title: 'Configurar tu zona horaria y el primer día de la semana',
  summary: 'Tu día y tus semanas siguen este dispositivo, salvo que elijas tú una zona horaria y un primer día. El hoy del diario, las semanas y el repaso del seguimiento vital, los objetivos de escritura y cada recordatorio los siguen.',
  route: '/profile',
  related: ['language-and-theme', 'life-tracking', 'email-choices', 'calendar-view', 'writing-goals'],
  sections: [
    {
      heading: 'Qué cambian',
      paragraphs: [
        'Tu **Zona horaria** decide cuándo empieza y termina tu día: la fecha que toma una entrada nueva, los periodos del repaso, tus objetivos y rachas de escritura, y la hora a la que llegan cada recordatorio y cada correo.',
        'El primer día de la semana decide cómo se cortan las semanas: las cuadrículas semanales y el repaso del seguimiento vital, los objetivos de escritura por semana, la vista de calendario y los días de la semana en las estadísticas.',
      ],
    },
    {
      heading: 'Elegirlos',
      steps: [
        'Abre **Perfil** › **Hora y calendario**.',
        'Mantén **La zona horaria de este dispositivo**, o elige **Otra zona horaria** y escribe una ciudad o región en **Buscar zonas horarias**, como Tokyo, y elígela de la lista.',
        'En **La semana empieza el**, mantén el primer día de este dispositivo, o elige lunes, domingo o sábado.',
        'Pulsa **Guardar hora y calendario**.',
      ],
      screenshot: {
        id: 'time-and-calendar',
        alt: 'La sección Hora y calendario del perfil: Otra zona horaria elegida con Asia/Tokyo escrito en Buscar zonas horarias, La semana empieza el en domingo, y la zona y el inicio de semana en uso, encima de Guardar hora y calendario.',
        caption: 'Mientras no elijas, las dos siguen el dispositivo en el que estás.',
      },
    },
    {
      heading: 'Cuando cambias el primer día de la semana',
      paragraphs: [
        'Cada valor semanal del seguimiento vital, y sus notas, pasa a la nueva semana que comparte más días con él. No se pierde nada: volver a elegir el primer día de antes devuelve cada valor a su semana.',
      ],
    },
  ],
  tips: [
    'Seguir el dispositivo va bien para viajar: tu día sigue el reloj del dispositivo en el que escribes.',
    'Las secciones de los recordatorios ya no tienen una zona horaria propia. Cada una dice cuál sigue.',
  ],
  limits: [
    'Cuando el navegador no puede saberlo, Thoughty usa Europe/Paris y semanas desde el lunes.',
    'Una cápsula del tiempo conserva la zona horaria en la que se selló, para abrirse cuando lo planeaste.',
  ],
};

export default article;
