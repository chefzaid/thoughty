import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'writing-goals',
  category: 'stats-and-moods',
  title: 'Fijar un objetivo de escritura',
  summary: 'Dale a un diario un objetivo de entradas por semana o de palabras por día, y sigue tu progreso y tus rachas en Estadísticas.',
  route: '/diaries',
  related: ['stats-overview', 'diaries', 'quiet-mode'],
  sections: [
    {
      heading: 'Fijar el objetivo',
      steps: [
        'Abre **Datos** › **Gestionar diarios** y pulsa **Editar** en un diario (o fíjalo al crear uno).',
        'En **Objetivo de escritura**, elige **Entradas por semana** o **Palabras por día**.',
        'Escribe el número al lado: de 1 a 50 entradas por semana, o de 10 a 10 000 palabras por día.',
        'Pulsa **Guardar**. La lista de diarios muestra ahora su objetivo.',
      ],
    },
    {
      heading: 'Seguirlo',
      paragraphs: [
        'Abre **Análisis** › **Estadísticas** en ese diario. **Objetivo de escritura** muestra el progreso de esta semana o de hoy, si se cumplió el objetivo, tu racha actual de semanas o días que lo cumplieron, y la mejor.',
        'En el mapa de actividad, una marca debajo de una semana indica un objetivo semanal cumplido, y un anillo marca un día que cumplió un objetivo diario.',
      ],
      screenshot: {
        id: 'stats-writing-goal',
        alt: 'La tarjeta Objetivo de escritura: 3 entradas por semana, una barra de progreso llena, 3 de 3 entradas esta semana, Objetivo cumplido esta semana, y las rachas actual y mejor.',
        caption: 'Un objetivo semanal, cumplido esta semana.',
      },
    },
  ],
  tips: [
    'Con **Todos los diarios**, Estadísticas muestra el objetivo y el progreso de cada diario uno al lado del otro.',
    'Elige **Sin objetivo** para quitarlo.',
  ],
  limits: [
    'Un diario tiene un objetivo como máximo. Las semanas empiezan tu primer día de la semana (el lunes salvo que tú o tu dispositivo digáis otra cosa, en **Perfil** › **Hora y calendario**).',
    'Una semana o un día que aún está en curso no rompe tu racha.',
    'El modo tranquilo oculta el objetivo y su progreso.',
  ],
};

export default article;
