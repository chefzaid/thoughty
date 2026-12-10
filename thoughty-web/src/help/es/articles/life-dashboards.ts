import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-dashboards',
  category: 'stats-and-moods',
  title: 'Tu vida de un vistazo: paneles y puntuaciones de los ámbitos',
  summary: 'Puntúa cada ámbito de tu vida y tu vida en conjunto mes a mes, compara dos periodos en la rueda de la vida, reúne gráficos, puntuaciones, objetivos, hábitos y la escritura y los estados de ánimo de tu diario en paneles, descubre qué cambia a la vez en tus indicadores y tu diario, y consulta la mediana, los trimestres, la media móvil y los récords de un indicador.',
  route: '/life',
  related: ['life-tracking', 'life-goals', 'stats-overview', 'quiet-mode'],
  sections: [
    {
      heading: 'Ver las puntuaciones de los ámbitos y tu puntuación vital',
      steps: [
        'Abre **Análisis** › **Seguimiento vital**, pulsa **Paneles** y luego **Puntuaciones de los ámbitos**.',
        'En **Periodos**, elige **Meses**, **Trimestres** o **Años**; para los meses, elige el **Año**.',
        'En **Gráfico**, elige **Líneas**, **Barras** o **Mapa de calor**. **Mostrar como tabla** da las mismas puntuaciones en cifras.',
      ],
      paragraphs: [
        'Cada valor se sitúa en la escala de su indicador, de 0 en su peor extremo a 10 en el mejor, en el sentido que el indicador dice mejor. La puntuación de un ámbito es la media de las puntuaciones de sus indicadores en el periodo, y tu puntuación vital la media de las de los ámbitos.',
        'Solo tienen puntuación los indicadores en una escala donde un sentido es mejor: valoraciones, sí o no, frecuencias, tendencias, y números o duraciones con un valor mínimo y uno máximo. Un mes cuenta los indicadores que sigues cada día, semana o mes; un año cuenta todos, los anuales incluidos.',
      ],
    },
    {
      heading: 'Elegir cuánto cuenta cada ámbito e indicador',
      steps: [
        'En **Seguimiento vital**, pulsa **Editar** en un ámbito y elige su **Peso en la puntuación vital**.',
        'En un ámbito, pulsa **Editar** en un indicador y elige su **Peso en la puntuación del ámbito**.',
        'Pulsa **Guardar**.',
      ],
      paragraphs: [
        'Cada ámbito e indicador cuenta una vez mientras no digas otra cosa. Elige hasta 10 veces más, o **No cuenta** para dejarlo fuera de las puntuaciones; sus valores siguen donde están.',
      ],
    },
    {
      heading: 'Comparar periodos en la rueda de la vida',
      steps: [
        'En **Puntuaciones de los ámbitos**, en **Rueda de la vida**, elige los **Periodos** y el **Periodo** que quieres ver.',
        'En **Comparar con**, elige otro periodo, como el año pasado, o **Nada**.',
      ],
      paragraphs: [
        'Cada radio es un ámbito, de 0 en el centro a 10 en el borde. El periodo comparado va en línea discontinua. **Mostrar como tabla** lista las puntuaciones de cada ámbito y cuánto cambió cada una.',
      ],
      screenshot: {
        id: 'life-scores-wheel',
        alt: 'La rueda de la vida con cuatro ámbitos: las puntuaciones de este año en línea continua y las del año pasado en discontinua, Trabajo y Salud más altos que el año pasado.',
        caption: 'Este año en la rueda de la vida, comparado con el año pasado.',
      },
    },
    {
      heading: 'Descubrir qué cambia a la vez',
      steps: [
        'Abre **Análisis** › **Seguimiento vital** y pulsa **Correlaciones**.',
        'En **Periodos**, elige **Meses**, **Trimestres** o **Años**.',
        'Lee las relaciones más fuertes y pulsa **Diagrama de dispersión** junto a una para ver cada periodo como un punto.',
        'En **Comparar**, elige un ámbito para ver sus indicadores entre sí y frente a tu estado de ánimo y los días que escribiste, o **Tu diario** para tu estado de ánimo, tu escritura y tus etiquetas más usadas. Pulsa un número para ver su diagrama de dispersión; **Mostrar como tabla** da los mismos periodos en cifras.',
        'En **Comparado con**, elige **El periodo siguiente** o **Dos periodos después** para ver qué suele venir antes de qué; la matriz lee entonces cada fila frente a cada columna después.',
        'En **Estaciones de**, elige cualquier serie para ver su media por mes o trimestre del año, a lo largo de los años.',
      ],
      paragraphs: [
        'Una correlación va de -1, cuando uno está alto mientras el otro está bajo, a 1, cuando están altos a la vez. Se lee en los periodos en que ambos tienen un valor, a partir de seis, y una relación aparece desde 0,3 en un sentido u otro. Dice que dos cosas subieron y bajaron juntas, nunca que una causara la otra.',
        'Arriba, **Lo que destaca** dice lo que sobresale: un último valor lejos de lo habitual, algo que sube o baja tres periodos seguidos (**Conviene mirarlo** cuando empeora, **Buena noticia** cuando mejora, según el sentido en que cada indicador es mejor), y lo que significan en cifras las relaciones más fuertes, como tu felicidad en los meses con más salidas frente a los demás.',
        'Cuenta cada indicador con números, con sus días o semanas promediados en cada mes. Tu estado de ánimo es la media de los que anotaste; los días escritos y las palabras cuentan desde tu primera entrada, cero en un periodo sin ninguna. No se envía nada: la página lo calcula a partir de lo que ya muestra, sin IA.',
      ],
    },
    {
      heading: 'Crear un panel',
      steps: [
        'En **Paneles**, pulsa **Empezar con un resumen** para tus puntuaciones, la rueda de la vida, tus objetivos, tus hábitos y la escritura y los estados de ánimo de tu diario, o **Empezar con uno vacío** y ponle un nombre.',
        'Pulsa **Organizar** y luego **Añadir un widget**.',
        'En **Lo que muestra**, elige el gráfico o el último valor de un indicador (tu patrimonio neto, por ejemplo), las puntuaciones, la rueda, los últimos elementos de un registro, tus objetivos, tus hábitos, tus últimos acontecimientos vitales, tu actividad de escritura o tus estados de ánimo, o las etiquetas más usadas de tu diario en los últimos doce meses. Elige el **Indicador** o el **Registro**, el **Gráfico** y los **Periodos** cuando los pida.',
        'Pulsa **Añadir un widget** y luego **Terminar**.',
      ],
      paragraphs: [
        'Añade varios paneles (un resumen, Salud, Dinero) con **Añadir un panel**; aparecen como pestañas. Mientras organizas, arrastra un widget a su sitio, o muévelo con las flechas en su asa; **Cambiar el nombre** y **Eliminar este panel** también están ahí.',
      ],
      screenshot: {
        id: 'life-dashboard-overview',
        alt: 'Un panel con las puntuaciones vital y de los ámbitos mes a mes y la rueda de la vida, un patrimonio neto con su cambio en un año, y los últimos libros leídos.',
        caption: 'Un panel de puntuaciones, un patrimonio neto y un registro.',
      },
    },
    {
      heading: 'Consultar las estadísticas de un indicador',
      steps: [
        'Abre un ámbito. En **Puntuaciones de**, elige un indicador.',
        'Junto a su media están su **Mediana**, su **Desviación típica** y su **Último récord**: dónde queda su último mes, trimestre o año entre todos.',
        'En **Media móvil**, elige de cuántos periodos hacer la media para una línea más suave en su gráfico. Sus puntuaciones trimestre a trimestre están bajo las del año.',
      ],
      paragraphs: [
        'Tus indicadores cuyo último periodo está entre sus tres mejores también aparecen en **Estadísticas**, en **Récords vitales**, junto a los récords personales del diario.',
      ],
    },
  ],
  tips: [
    'Debajo de cada gráfico, **Compartir como imagen** lo dibuja como imagen, con los **Colores** que elijas, para descargarla, copiarla o compartirla; se queda en tu dispositivo hasta entonces.',
    'Las puntuaciones siguen cada valor en cuanto lo guardas, fórmulas incluidas.',
    'Un mapa de calor escribe cada puntuación en su casilla, así que también se lee sin color.',
  ],
  limits: [
    'Puedes tener 10 paneles de 20 widgets cada uno. Un widget se va con el indicador o el registro que muestra.',
    'Las semanas empiezan en tu primer día de la semana, y el mes en curso es tu mes en tu zona horaria (**Perfil** › **Hora y calendario**).',
    'El modo tranquilo deja fuera tu actividad de escritura, las rachas, las cifras de los objetivos y los récords. El desenfoque de privacidad oculta cada puntuación y cada valor.',
  ],
};

export default article;
