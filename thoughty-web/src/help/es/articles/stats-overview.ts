import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'stats-overview',
  category: 'stats-and-moods',
  title: 'Tus estadísticas de un vistazo',
  summary: 'Cuánto y cuándo escribes, tu actividad día a día, tus etiquetas y los vínculos entre ellas.',
  route: '/stats',
  related: ['writing-goals', 'moods', 'records-and-habits', 'diaries', 'shared-diaries', 'ai-readings'],
  sections: [
    {
      heading: 'Abrir tus estadísticas',
      steps: [
        'Abre **Análisis** › **Estadísticas**.',
        'Elige un diario en las pestañas de arriba, o **Todos los diarios**. Todo lo que hay en la página sigue tu elección.',
      ],
      paragraphs: [
        'Las cifras de arriba cuentan tus entradas, tus etiquetas, tus años de escritura y tus palabras. Debajo vienen tu objetivo de escritura y **Actividad del diario por día**: un año de cuadraditos, uno por día, más oscuros los días con más entradas.',
      ],
      screenshot: {
        id: 'stats-overview',
        alt: 'La parte de arriba de la página Estadísticas: el total de entradas, las etiquetas distintas, los años de actividad y las medias, el objetivo de escritura de 3 entradas por semana, y un año de cuadraditos de actividad con una marca debajo de cada semana que cumplió el objetivo.',
        caption: 'El resumen, el objetivo y un año de escritura, día a día.',
      },
    },
    {
      heading: 'Leer el mapa de actividad',
      steps: [
        'Señala un día, o llega a él con las flechas, para ver su fecha, sus entradas y sus palabras.',
        'Haz clic en un día, o pulsa `Intro`, para abrirlo en tu diario.',
      ],
      paragraphs: [
        'En una pantalla táctil, un primer toque muestra el día y un segundo lo abre.',
      ],
    },
    {
      heading: 'Más abajo',
      steps: [
        '**Entradas por año** y **Entradas por mes**. **Mostrar como tabla** convierte cualquier gráfico en una tabla.',
        '**Cuándo escribes**, y luego **Etiquetas principales** y **Etiquetas principales por año**.',
        '**Estados de ánimo anotados** y **Etiquetas y estados de ánimo**, a partir de los estados de ánimo que eliges.',
        '**Récords personales**, **Conexiones** entre tus entradas y tus etiquetas, y **Las palabras que más usas**.',
        'Por último, las lecturas de la IA: **Tono y estado de ánimo**, **Temas tratados** y **Tendencias de escritura**.',
      ],
    },
  ],
  tips: [
    'Elige un diario compartido contigo para contarlo entero: todas las entradas de los miembros que puedes leer, y cuántas escribió cada uno. Tu racha, tus objetivos y tus récords personales siguen siendo tuyos.',
    'Las semanas empiezan tu primer día de la semana y los días van según tu propio reloj, ambos configurados en **Perfil** › **Hora y calendario**.',
  ],
  limits: [
    'Las entradas de la papelera nunca se cuentan.',
    'Las lecturas de la IA solo aparecen mientras la IA está activada. Todo lo demás no necesita IA.',
    'Con el modo tranquilo activado, las cifras se ocultan.',
  ],
};

export default article;
