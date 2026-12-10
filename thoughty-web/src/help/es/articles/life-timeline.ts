import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-timeline',
  category: 'stats-and-moods',
  title: 'Tu vida en una línea: acontecimientos vitales, etapas y estados',
  summary: 'Marca entradas como acontecimientos vitales, da a tus etapas de la vida un ámbito y un estado como En pareja, míralas con tus elementos de registro y tus puntuaciones en una línea que acercas desde tu vida entera hasta un mes, consulta los logros y reveses de cada año, fija tus esperanzas e intenciones para un año y mira cómo fue, y mide con una fórmula la parte de un periodo pasada en un estado.',
  route: '/life',
  related: ['life-tracking', 'life-eras', 'life-dashboards', 'quiet-mode'],
  sections: [
    {
      heading: 'Marcar una entrada como acontecimiento vital',
      steps: [
        'En el Diario, abre el menú **Más acciones** de una entrada y elige **Marcar como acontecimiento vital**.',
        'En **Ámbito**, elige el ámbito al que pertenece, o **Sin ámbito**.',
        'En **Cómo pesó**, elige de **Muy duro** a **Muy feliz** y pulsa **Marcar**.',
      ],
      paragraphs: [
        'La entrada queda como está: su día, su título, sus palabras y sus fotos son los del acontecimiento. Lleva una insignia **Acontecimiento vital**, que abre tu línea de vida. Elige **Cambiar el acontecimiento vital** en el mismo menú para cambiar su ámbito o cómo pesó, o **Quitar la marca**.',
      ],
      screenshot: {
        id: 'life-event-mark',
        alt: 'La ventana Marcar como acontecimiento vital de una entrada, con Relaciones elegido como ámbito y Muy feliz elegido para cómo pesó.',
        caption: 'Marcar una entrada como acontecimiento vital.',
      },
    },
    {
      heading: 'Recorrer tu línea de vida',
      steps: [
        'Abre **Análisis** › **Seguimiento vital** y pulsa **Línea de vida**.',
        'Se abre con tu vida entera. Pulsa una década o un año bajo la línea, o **Acercar**, para ver una década, un año y luego un mes día a día; **Alejar**, **Antes** y **Después** te permiten moverte.',
        'Pulsa la marca de un acontecimiento vital para abrir su ficha, con sus palabras, sus fotos y **Abrir la entrada**. En **Ámbito**, elige un ámbito para ver solo sus etapas, acontecimientos, elementos y puntuación.',
        'Pulsa **Ver como lista** para tener lo mismo en una tabla, por orden de fecha, con las puntuaciones del periodo.',
      ],
      paragraphs: [
        'Las etapas de la vida son franjas, rayadas cuando nombran un estado. La línea es tu puntuación vital, o la del ámbito, año a año o mes a mes. Las marcas son los acontecimientos vitales, ▲ felices y ▼ duros, dobles cuando lo son mucho; los trazos son los elementos de registro hechos o en curso.',
      ],
      screenshot: {
        id: 'life-timeline-year',
        alt: 'La línea de vida de un año: un trabajo y una pareja como franjas, la puntuación vital como línea, cuatro acontecimientos vitales marcados felices o duros y dos viajes.',
        caption: 'Un año en la línea de vida.',
      },
    },
    {
      heading: 'Escribir un logro o un revés',
      steps: [
        'En el Diario, elige **Logro** o **Revés** en **Plantilla de entrada**.',
        'En **Acontecimiento vital**, cambia **Cómo pesó** o elige su **Ámbito** si quieres, y luego escribe y guarda la entrada.',
      ],
      paragraphs: [
        'La entrada queda marcada como acontecimiento vital en cuanto se guarda. Pulsa **No marcarla** para guardarla como una entrada normal. Una cápsula del tiempo nunca se marca mientras está sellada.',
      ],
    },
    {
      heading: 'Ver los logros y reveses de cada año',
      paragraphs: [
        'Bajo la línea, **Logros y reveses** muestra los acontecimientos vitales del año que salieron bien y los que fueron duros, con su ámbito; elige otro **Año** cuando la línea muestra una década o más.',
        'La página de cada ámbito muestra los suyos en **Acontecimientos vitales**.',
      ],
    },
    {
      heading: 'Fijar tus esperanzas e intenciones para un año',
      steps: [
        'Abre **Análisis** › **Seguimiento vital** y pulsa **Perspectivas del año**.',
        'Para **La vida en conjunto** y cada ámbito, elige una **Puntuación esperada** de 10 y escribe tus **Intenciones**; luego pulsa **Guardar las perspectivas**.',
        'Pulsa **Año anterior**, **Año siguiente** o **Este año** para ver otro año.',
      ],
      paragraphs: [
        'A lo largo del año, una tabla muestra cada esperanza junto a la puntuación del año hasta ahora y, cuando el año termina, junto a la puntuación obtenida. Una puntuación a menos de medio punto de la esperanza la alcanza. Debajo están los logros y reveses del año.',
        'Deja vacías una esperanza y las intenciones y guarda para quitar esas perspectivas.',
      ],
    },
    {
      heading: 'Dar un ámbito y un estado a una etapa de la vida',
      steps: [
        'Abre **Perfil** › **Etapas de la vida** y añade o cambia una etapa.',
        'En **Ámbito del Seguimiento vital**, elige el ámbito y escribe su **Estado**, como En pareja, Con empleo o Lesionado.',
        'Pulsa **Añadir la etapa** o **Guardar los cambios**.',
      ],
      paragraphs: [
        'Los gráficos del ámbito, en su página y en tus paneles, muestran sus estados y tus etapas sin ámbito (como Universidad) como franjas y sus acontecimientos vitales como marcas, que también se leen en la descripción de cada gráfico y bajo su tabla. Un estado escrito una vez se ofrece de nuevo para la etapa siguiente.',
        'En una fórmula, `share("En pareja")` es la parte de cada periodo pasada en ese estado, de 0 a 1, según todas las etapas que lo nombran. `round(share("En pareja") * 12, 1)` en una fórmula anual da los meses pasados en pareja cada año; el periodo en curso cuenta hasta hoy.',
      ],
    },
    {
      heading: 'Marcar un momento en la celda de una métrica',
      paragraphs: [
        'Cuando un acontecimiento vital sería demasiado amplio, escribe `|` después de un valor en la cuadrícula de un ámbito, con unas palabras si quieres: `2 | ruptura` en un mes de Vida amorosa. La marca se guarda con el valor y aparece en la celda tal como la escribiste.',
        'El gráfico de la métrica dibuja cada marca como una línea discontinua en medio de su periodo, que también se lee en la descripción del gráfico y bajo su tabla. Escribe el valor solo para quitar la marca. Una marca siempre acompaña a un valor o a n/a, y admite hasta 100 caracteres.',
      ],
    },
  ],
  tips: [
    'Cada marca de la línea es un botón y cada fecha bajo ella acerca la vista: la línea de vida se usa por completo con el teclado.',
    'Marca una ruptura, una mudanza o un nuevo trabajo: aparecen en los gráficos del ámbito justo donde cambiaron sus puntuaciones.',
  ],
  limits: [
    'Puedes marcar 2000 entradas como acontecimientos vitales. Las cápsulas del tiempo selladas no se pueden marcar, y las entradas bloqueadas solo aparecen desbloqueadas.',
    'Hoy es tu día en tu zona horaria (**Perfil** › **Hora y calendario**).',
    'El modo tranquilo no dice cuántas cosas muestra la línea. Desenfocar el texto oculta las palabras y las fotos de los acontecimientos, los nombres de las etapas, los elementos y las puntuaciones.',
  ],
};

export default article;
