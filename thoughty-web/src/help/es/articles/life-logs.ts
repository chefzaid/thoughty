import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-logs',
  category: 'stats-and-moods',
  title: 'Lleva registros de viajes, libros y lo que quieras',
  summary: 'Lleva registros de viajes, libros, entrenamientos o lo que quieras, cada elemento con sus días, estado, etiquetas y campos; míralos en tabla, fichas, calendario, línea de tiempo o récords, ordénalos, búscalos y fíltralos, repítelos y cuéntalos por mes.',
  route: '/life',
  related: ['life-tracking', 'life-dashboards', 'life-timeline', 'tags'],
  sections: [
    {
      heading: 'Lleva un registro',
      steps: [
        'Bajo las puntuaciones de un ámbito, en **Registros**, pulsa **Nuevo registro**, ponle un nombre, como Viajes o Libros, y un emoji si quieres, y pulsa **Añadir el registro**.',
        'Pulsa **Ajustes** y después **Añadir un campo** para cada cosa que guardan sus elementos: un texto, un número, un importe, una valoración, un sí o no, una opción, una fecha o un enlace.',
        'Pulsa **Añadir un elemento** para añadir uno: su título, su estado, el día en que ocurrió (y su último día, si duró) y sus campos.',
      ],
      screenshot: {
        id: 'life-tracking-logs',
        alt: 'Un registro Escapadas en tabla: Lisbon, Marrakesh, Florence, Montreal, Naxos y Porto, cada uno con sus fechas, su estado, su país, su región, con quién, sus gastos y su valoración, después el lago de Como previsto y un deseo de Japón, bajo los botones Tabla, Fichas y Por mes y los menús Mostrar y Agrupar por.',
        caption: 'Un registro de viajes, con un plan y un deseo.',
      },
      paragraphs: [
        'Un elemento pasa de **Deseo** a **Previsto**, **En curso** y **Hecho**, o queda **Abandonado**. Muestra solo tus deseos en **Mostrar**, y agrúpalos por una opción, como la región, en **Agrupar por**, para una lista de sueños por región. Cuando un deseo se cumpla, cambia su estado a Hecho y ponle su fecha.',
        'Muestra los elementos como **Tabla** o como **Fichas**. Los enlaces se abren en una pestaña nueva.',
        'Cuando hay elementos que rellenan un campo, su tipo no cambia; su nombre y sus opciones sí pueden cambiar, y renombrar una opción conserva los elementos que la eligieron.',
        'En lugar de empezar de cero, tras **Nuevo registro**, elige uno en **O empieza con un registro ya preparado** (escapadas, libros, películas, sesiones de entrenamiento, eventos, citas…) y pulsa **Añadir este registro**: llega con sus campos, en tu idioma, para cambiarlos como quieras.',
        'Muéstralos en un **Calendario**, un mes cada vez, cada elemento en cada uno de sus días; pulsa uno para cambiarlo.',
        'O en una **Línea de tiempo**: una franja por año, cada elemento una barra desde su primer día hasta el último.',
        'En **Ordenar por**, ponlos de más recientes o más antiguos, por título, por estado o por cualquier campo: números y valoraciones de mayor a menor, palabras de la A a la Z, fechas de la más temprana.',
        'Escribe en **Buscar** para quedarte con los elementos cuyo título, palabras u opciones contienen cada palabra que escribes, sin importar mayúsculas ni acentos.',
        'Cada registro se abre como lo dejaste en este dispositivo: la misma vista, orden, estado y agrupación.',
        'En **Solo**, quédate con los elementos que tienen un valor de un campo de opciones o de sí o no, como Europa en un campo Región.',
        'Dale **Etiquetas** a un elemento, las mismas que las de tu diario: se muestran bajo su título y **Buscar** las encuentra.',
        'Elige **Récords** para ver lo mejor y lo último de un número, un importe o una valoración, con sus días y el cambio desde el primero: en **Lo mejor de**, elige el campo, como la carga de un registro de series de pesas o su volumen (series × repeticiones × carga), y en **Para cada**, un campo de palabras u opciones, como el ejercicio, o **Todo el registro**.',
        'Para un elemento que vuelve, como una suscripción o una sesión semanal, elige **Cada semana**, **Cada mes** o **Cada año** en **Se repite**, y un último día en **Hasta el (opcional)** si termina. Se añade una copia con los mismos campos cada día en que cae, hasta hoy; una copia que borres no se vuelve a añadir.',
      ],
    },
    {
      heading: 'Cuenta un registro por mes',
      paragraphs: [
        'Pulsa **Por mes** para ver cuántos elementos ocurrieron cada mes de cada año, con el total de cada año, el de cada mes y su media por año. En **Contar**, elige en su lugar un número o un importe, como Gastos, para ver sus totales, como el gasto en viajes por año.',
        'Solo cuentan los elementos hechos o en curso, en el mes en que empezaron. Los deseos, los planes y los abandonados no cuentan.',
      ],
      screenshot: {
        id: 'life-tracking-log-matrix',
        alt: 'El registro Escapadas por mes y año: una fila para 2026, 2025 y 2024 con el número de viajes de cada mes y un total, y después los totales de cada mes y la media por año.',
        caption: 'Los viajes contados por mes y año.',
      },
    },
  ],
};

export default article;
