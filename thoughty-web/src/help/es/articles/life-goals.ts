import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-goals',
  category: 'stats-and-moods',
  title: 'Fijar objetivos y mantener hábitos en el Seguimiento vital',
  summary: 'Da una meta a un indicador, fija objetivos en cualquier indicador o registro, como una felicidad media de 4 este año o 20 libros, marca tus hábitos diarios o semanales y compara tu semana tipo con lo que pasó.',
  route: '/life',
  related: ['life-tracking', 'writing-goals', 'quiet-mode'],
  sections: [
    {
      heading: 'Dar una meta a un indicador',
      steps: [
        'Abre **Análisis** › **Seguimiento vital**, luego un ámbito, y pulsa **Editar** en un indicador.',
        'En **Objetivos y hábitos**, escribe su **Meta**: al menos este valor cuando más alto es mejor, como máximo este valor cuando más bajo es mejor.',
        'Pulsa **Guardar**. Las puntuaciones del indicador dicen entonces cuántos de sus periodos alcanzaron la meta.',
      ],
      paragraphs: [
        'La meta de una puntuación es uno de sus valores. Los sí o no, las opciones, los textos y los indicadores donde ningún sentido es mejor no tienen meta.',
      ],
    },
    {
      heading: 'Fijar un objetivo',
      steps: [
        'En **Seguimiento vital**, pulsa **Objetivos y hábitos** y luego **Fijar un objetivo**.',
        'En **Qué mide**, elige un indicador o un registro de cualquier ámbito.',
        'Elige la **Medida**: la **Media** o el **Total** de los valores de un indicador, los **Periodos que alcanzan su meta** (o **Periodos con sí**), o los **Elementos hechos** de un registro, o el total o la media de uno de sus campos de número.',
        'Elige el **Propósito**, **Al menos** o **Como máximo**, escribe la **Meta** y elige el periodo en **Durante**: **Cada semana**, **Cada mes**, **Cada trimestre**, **Cada año** o **Entre dos días**.',
        'Pulsa **Fijar un objetivo**.',
      ],
      paragraphs: [
        'Cada objetivo muestra cuánto lleva y cómo va. Cuando va por detrás, dice con suavidad cuánto a estas alturas lo mantendría bien encaminado; un límite superado espera al periodo siguiente. No se pierde nada cuando un objetivo no se alcanza.',
        'Un libro cuenta una vez hecho, en su último día o, sin él, en su día.',
      ],
      screenshot: {
        id: 'life-goals-progress',
        alt: 'Dos objetivos: una felicidad media de al menos 4 este año, bien encaminada en 4,25, y Leer más, 6 de 20 libros este año, con una nota de que unos 7 a estas alturas lo mantendrían bien encaminado.',
        caption: 'Objetivos con su progreso y una nota sobre el ritmo.',
      },
    },
    {
      heading: 'Marcar tus hábitos',
      steps: [
        'Haz de un indicador de sí o no diario o semanal un hábito: marca **Un hábito** en sus ajustes.',
        'En **Objetivos y hábitos**, pulsa **Hecho hoy** (o **Hecho esta semana**) cuando lo hayas hecho. Púlsalo otra vez para retirar la marca.',
      ],
      paragraphs: [
        'Cada hábito muestra sus últimos siete días o semanas y, mientras dura, cuántos seguidos has marcado. Hoy sigue abierto hasta que termina, y un día que no aplica se salta. Una racha terminada nunca se cuenta.',
      ],
    },
    {
      heading: 'Planificar tu semana tipo',
      steps: [
        'En los ajustes de un indicador, marca los días en **Planificado en tu semana tipo el**: un sí o no diario en esos días, o un número de días contado cada semana, mes o año, como los días de pesas el lunes, el miércoles y el viernes.',
        'Abre **Objetivos y hábitos**. **Programa de la semana** lista lo que planifica cada día de tu semana, los días de esta semana junto a lo que pasó, y los últimos meses de cada número de días, planificado junto a hecho.',
      ],
      screenshot: {
        id: 'life-goals-habits',
        alt: 'Un hábito Estiramientos marcado hoy, 5 días seguidos, sus últimos siete días marcados, y el programa de la semana: pesas el lunes, el miércoles y el viernes y carrera el martes y el sábado.',
        caption: 'Un hábito con su racha, y el programa de la semana.',
      },
    },
  ],
  tips: [
    'Tus objetivos también aparecen en **Estadísticas**, en **Objetivos de vida**, junto al objetivo de escritura.',
    'Las plantillas El ejemplo completo y Entrenamiento: lo básico planifican un programa de entrenamiento: pesas el lunes, el miércoles y el viernes, y cardio el martes y el jueves.',
  ],
  limits: [
    'Puedes tener 50 objetivos. Un objetivo se va con el indicador, el registro o el campo que mide.',
    'Las semanas empiezan en tu primer día de la semana, y hoy es tu día en tu zona horaria (**Perfil** › **Hora y calendario**).',
    'El modo tranquilo oculta las cifras de progreso y las rachas, y mantiene los objetivos, sus palabras y las marcas.',
  ],
};

export default article;
