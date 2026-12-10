import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-tracking',
  category: 'stats-and-moods',
  title: 'Sigue los ámbitos de tu vida',
  summary: 'Sigue los ámbitos de tu vida, como Salud, Trabajo o Amigos, con tus propias puntuaciones, números, duraciones, sí o no, opciones, tendencias y textos, cada día, semana, mes, trimestre o año, consulta sus medias y gráficos, y lleva registros de viajes, libros o cualquier otra cosa, rellena todo lo que toca en un solo repaso escribe notas sobre tus valores y los elementos de tus registros en tu diario, cuenta las entradas de una etiqueta o una persona, calcula indicadores a partir de otros con fórmulas, y trae tu historial desde una hoja de cálculo.',
  route: '/life',
  related: ['life-eras', 'life-goals', 'life-dashboards', 'life-timeline', 'stats-overview', 'quiet-mode', 'download-your-data'],
  sections: [
    {
      heading: 'Actívalo',
      steps: [
        'Abre **Perfil** y ve a **Apariencia**.',
        'Activa **Seguimiento vital** y pulsa **Guardar los cambios**.',
        'Abre **Análisis** › **Seguimiento vital**.',
      ],
      paragraphs: [
        'Al desactivarlo se vuelve a ocultar y se conserva todo lo que registraste.',
        'En **Moneda de los importes**, elige o escribe la moneda de tus importes, como € o CHF: los nuevos campos de importe y los importes de las plantillas la usan. Vacía, los importes usan $ en inglés y € en francés y español.',
      ],
    },
    {
      heading: 'Empieza desde una plantilla',
      steps: [
        'La primera vez que abras **Seguimiento vital**, elige una plantilla, como Vida: lo básico, Trabajo: lo básico o El ejemplo completo, o elige **Elegir los ámbitos yo** y marca los ámbitos que quieras.',
        'Pulsa **Siguiente: elegir los indicadores**.',
      ],
      screenshot: {
        id: 'life-tracking-start',
        alt: 'El primer paso de la configuración del seguimiento vital: ocho plantillas, de Vida: lo básico a El ejemplo completo, cada una con su descripción, sus ámbitos y su número de indicadores, y después Elegir los ámbitos yo.',
        caption: 'Empieza desde una plantilla, o desde los ámbitos que elijas.',
      },
      paragraphs: [
        'El ejemplo completo es la configuración entera de una persona, con once ámbitos: Vida, Salud, Trabajo, Pasiones, Vida social, Entrenamiento, Finanzas, Patrimonio, Viajes, Actividades y Bienes, y los registros que los acompañan, como Escapadas, Libros y Compras. Tómalo entero y recórtalo, o toma solo lo que encaje con tu vida.',
        'Viajes y lecturas te da un registro de Escapadas con los viajes que sueñas, y registros de festivales y libros.',
      ],
    },
    {
      heading: 'Elige los indicadores y empieza',
      steps: [
        'Desmarca los indicadores que no quieras. Cada uno dice qué es: su tipo, con qué frecuencia se sigue y en qué sentido es mejor.',
        'Para seguir algo tuyo, escribe su nombre en **Tu propio indicador**, elige una puntuación del 1 al 5 o un número, mensual o anual, y pulsa **Añadir**.',
        'Pulsa **Empezar el seguimiento**.',
      ],
      screenshot: {
        id: 'life-tracking-pick-metrics',
        alt: 'El ámbito Vida en la configuración: Felicidad y General marcados, las demás puntuaciones de Perspectivas sin marcar, y Gratitud, un indicador propio, marcado, con un campo para añadir otro.',
        caption: 'Los indicadores de una plantilla, con uno tuyo.',
      },
      paragraphs: [
        'Un mensaje dice qué se añadió. Pulsa **Deshacer** para quitarlo: se va todo lo que añadió la plantilla, salvo los indicadores en los que hayas registrado valores desde entonces.',
        'Más adelante, pulsa **Añadir desde una plantilla** arriba del seguimiento vital para añadir más. Una plantilla nunca cambia lo que tienes: un ámbito o indicador con el mismo nombre se queda como está, y solo se añade lo que falta.',
      ],
    },
    {
      heading: 'Añade tus ámbitos',
      steps: [
        'Pulsa **Añadir un ámbito**, escribe un **Nombre** y, si quieres, un **Emoji**, un **Color de acento** y una **Descripción**.',
        'Pulsa **Añadir ámbito**.',
        'Mueve un ámbito arrastrándolo, o con las flechas arriba y abajo sobre su asa.',
      ],
      screenshot: {
        id: 'life-tracking-areas',
        alt: 'La página Seguimiento vital con tres ámbitos, Salud, Trabajo y Amigos, cada uno con su emoji, su descripción, su número de indicadores y sus botones editar, archivar y eliminar.',
        caption: 'Tus ámbitos, en tu orden.',
      },
      paragraphs: [
        'Archiva un ámbito para guardarlo con sus indicadores y valores, o elimínalo para borrarlos para siempre. Los **Subámbitos** agrupan los indicadores de un ámbito, como Citas, Amigos y Familia.',
      ],
    },
    {
      heading: 'Elige qué seguir',
      steps: [
        'Abre un ámbito y pulsa **Añadir un indicador**.',
        'Elige su **Tipo**: una **Puntuación**, en una escala del 1 al 5 salvo que elijas otra, con una etiqueta por puntuación si quieres; un **Número**, con una **Unidad** y valores mínimo y máximo opcionales; una **Duración**, **Contado en** minutos, horas, días, semanas, meses o años; **Sí o no**; una **Opción** entre **Opciones** que escribes; una **Frecuencia**, de Nunca a Mucho; una **Tendencia**, de `--` (mucho peor que antes) a `++` (mucho mejor); o un **Texto**, unas palabras para cada periodo.',
        'Elige si es **Diario**, **Semanal**, **Mensual**, **Trimestral** o **Anual**, en qué sentido es mejor, y escribe una **Ayuda (opcional)** que diga qué significa cada valor.',
        'Pulsa **Añadir indicador**.',
      ],
      screenshot: {
        id: 'life-tracking-choice',
        alt: 'El formulario de un indicador Opción semanal llamado Compañía, con sus cuatro opciones, Solo, En pareja, Amigos y Familia, cada una con un botón para quitarla, y Añadir una opción debajo.',
        caption: 'Una opción, con tus propias respuestas.',
      },
      paragraphs: [
        'Cambiar el nombre de una opción conserva los valores registrados con ella. Una opción en uso no se puede quitar hasta cambiar sus valores.',
        'En cuanto un indicador tiene valores, su tipo, su frecuencia y la unidad de una duración ya no cambian: redefínelo para cambiarlos. Archiva un indicador que dejes de seguir: sus valores se conservan.',
      ],
    },
    {
      heading: 'Compartir una escala entre puntuaciones',
      steps: [
        'En la página de Seguimiento vital, en **Escalas**, pulsa **Añadir una escala**.',
        'Escribe un **Nombre**, elige la **Puntuación más baja** y la **Puntuación más alta**, escribe una palabra para cada puntuación si quieres y pulsa **Añadir escala**.',
        'En el formulario de una puntuación, elige la escala en **Escala**.',
      ],
      screenshot: {
        id: 'life-tracking-scales',
        alt: 'La sección Escalas con dos escalas, Calidad y Estrés, cada una de 1 a 5 con una palabra para cada puntuación y seguida por un indicador, con los botones de editar y eliminar.',
        caption: 'Las escalas que comparten tus puntuaciones.',
      },
      paragraphs: [
        'Una puntuación que sigue una escala toma sus puntuaciones y sus palabras. Edita la escala y cada puntuación que la sigue cambia con ella; se rechaza un cambio que dejaría fuera una puntuación ya registrada. Elimina una escala y sus puntuaciones conservan su escala y sus palabras como propias.',
        'Las plantillas añaden a tus escalas las que usan sus puntuaciones, como Calidad o Estrés.',
      ],
    },
    {
      heading: 'Rellena la cuadrícula',
      paragraphs: [
        'Cada indicador tiene una cuadrícula que sigue su frecuencia. Los indicadores diarios comparten una cuadrícula de un mes, una fila por día, con botones para ir al mes anterior o siguiente. Un indicador semanal tiene una fila por año y una columna por semana (las semanas empiezan tu primer día de la semana, el lunes salvo que tú o tu dispositivo digáis otra cosa, en **Perfil** › **Hora y calendario**); uno mensual una columna por mes; uno trimestral una columna por trimestre. Los indicadores anuales comparten una fila de años. Escribe un valor y pasa a otra celda para guardarlo.',
        'Escribe un número para una puntuación, un número o una duración: una duración en horas también admite horas y minutos, como `7:30` o `7h30`. Para los demás tipos, escribe la palabra, su comienzo o su número en la lista bajo la cuadrícula: `sí` o `no`, `a menudo`, `2` para la segunda opción, o el signo de una tendencia, `--`, `-`, `=`, `+` o `++`. Un texto admite hasta 500 caracteres.',
        'Deja una celda vacía cuando no haya datos: no es cero. Escribe `n/a` cuando el periodo no aplique, como un indicador de trabajo en un mes sin empleo.',
        'Muévete entre celdas con las flechas. Intro guarda y baja, y Escape vuelve a lo guardado. Un valor que no encaja se queda en su celda, marcado, con el motivo debajo de la cuadrícula.',
        'Un valor de una escala lleva un color: del naranja, peor, al azul, mejor, según en qué sentido es mejor para su indicador, así que mejor siempre tiene el mismo color; un indicador en el que ningún sentido es mejor va del violeta claro (más bajo) al violeta oscuro (más alto). Una barra bajo cada valor crece cuanto mejor (o más alto) es, así que se lee sin necesidad de los colores. La leyenda está encima de las cuadrículas, y el desenfoque de privacidad también oculta los colores.',
      ],
      screenshot: {
        id: 'life-tracking-grid',
        alt: 'La cuadrícula del indicador Felicidad, con una fila por año de 2024 a 2026 y una columna por mes: celdas con puntuaciones del 1 al 5 coloreadas del naranja al azul, cada una con una barra debajo, una con n/a, y las etiquetas de la escala bajo la cuadrícula.',
        caption: 'Una puntuación mensual: las celdas vacías no tienen datos.',
      },
    },
    {
      heading: 'Copiar, pegar y rellenar varias celdas',
      steps: [
        'Haz clic en una celda, o llega a ella con las flechas, y mantén Mayús mientras pulsas las flechas (o Mayús+clic en otra celda) para seleccionar un bloque de celdas.',
        'Pulsa `Ctrl+C` (`Cmd+C` en un Mac) para copiarlo: una hoja de cálculo lo recibe en filas y columnas.',
        'Copia celdas en una hoja de cálculo, haz clic en la primera celda a la que van y pulsa `Ctrl+V`. Un solo valor pegado en un bloque rellena todas sus celdas.',
        'Para repetir un valor, selecciónalo con las celdas de debajo o a su derecha y pulsa **Rellenar hacia abajo** (`Ctrl+D`) o **Rellenar a la derecha** (`Ctrl+R`); con una sola fila o columna seleccionada, se copian en ella las celdas de encima o de la izquierda.',
      ],
      screenshot: {
        id: 'life-tracking-paste',
        alt: 'Una cuadrícula Ánimo de 2024 a 2026 tras pegar dos filas de una hoja de cálculo: cuatro celdas de 2025 seleccionadas y enmarcadas, luego Rellenar hacia abajo, Rellenar a la derecha y Deshacer el pegado, 11 valores pegados y 1 rechazado, Ánimo, mayo de 2025, con el motivo.',
        caption: 'Lo que hizo un pegado, y lo que rechazó, bajo la cuadrícula.',
      },
      paragraphs: [
        'Cada celda lee su texto como si lo hubieras escrito, para su propio indicador. Un valor que no admite se rechaza y aparece bajo la cuadrícula con el motivo; los demás se guardan. Una celda vacía pegada sobre un valor deja el periodo sin datos.',
        'Las celdas que no se escriben, como las de una fórmula, los recuentos de un contador o de un registro, un resumen o un periodo fuera de las fechas de un indicador, se omiten y se cuentan, y los valores que caen fuera de la cuadrícula se dejan fuera.',
        'Pulsa **Deshacer el pegado** o **Deshacer el relleno**, o `Ctrl+Z` en una celda, para devolver lo que cambió el último pegado o relleno. Un lector de pantalla dice cuántas celdas están seleccionadas, y lo que hizo un pegado.',
      ],
    },
    {
      heading: 'Importar tu historial desde una hoja de cálculo',
      steps: [
        'En **Seguimiento vital**, pulsa **Importar una hoja de cálculo** y elige un archivo CSV o Excel (.xlsx).',
        'Comprueba cómo está organizada: **Cuadrículas año × mes** (una fila por año y una columna por mes, una cuadrícula por indicador bajo su nombre), **Una fila por fecha** (las fechas en una columna, un indicador en cada una de las demás) o **Un valor por fila** (una fecha, el nombre de un indicador y su valor), y qué columnas tienen las fechas, los nombres y los valores.',
        'En **En tus indicadores**, elige el indicador al que va cada cuadrícula, columna o nombre, o **Dejar fuera**. Lo que se llama como uno de tus indicadores, solo o tras el nombre de su ámbito, se elige por ti.',
        'Lee lo que haría la importación, marca **Reemplazar los valores ya registrados** si tu hoja de cálculo debe mandar, y pulsa el botón de importar.',
      ],
      screenshot: {
        id: 'life-tracking-import',
        alt: 'La importación de una hoja de cálculo: la cuadrícula Ánimo en A2 va a Ánimo y la cuadrícula Peso en A6 a Peso, con 24 y 12 valores; Reemplazar los valores ya registrados está marcado; 35 valores nuevos y 1 rechazado, G4, Ánimo, junio de 2024, con el motivo; luego Importar 35 valores.',
        caption: 'Cada cuadrícula va a uno de tus indicadores, comprobada antes de guardar nada.',
      },
      paragraphs: [
        'El archivo se lee en tu navegador: solo se envían los valores que importas. Las fechas pueden escribirse `2025-03-14`, `2025-03`, `2025`, `2025-Q1`, `marzo de 2025` o `14/03/2025`, y también se leen las fechas de Excel. Una fecha debe decir a qué periodo corresponde: un mes basta para un indicador mensual, no para uno diario.',
        'Cada valor se comprueba como lo comprueba la cuadrícula, junto con las fechas del indicador; un valor dado dos veces se queda con el último. Las celdas vacías se omiten: una importación nunca borra lo que registraste. Los periodos que calcula un contador o un registro se quedan como están.',
        'Pulsa **Deshacer la importación** para dejarlo todo como estaba.',
      ],
    },
    {
      heading: 'Sigue algo cada día',
      paragraphs: [
        'Los indicadores diarios, como las horas de sueño o un paseo al aire libre, se rellenan un mes cada vez: los valores de un día en fila, los de un indicador en columna. La fila de hoy espera a que acabe el día.',
      ],
      screenshot: {
        id: 'life-tracking-daily',
        alt: 'La cuadrícula diaria de mayo de 2026 con dos indicadores, Noches en horas y Paseo al aire libre: los trece primeros días tienen horas como 7:30 y Sí o No, y el 14 sigue vacío.',
        caption: 'Los indicadores diarios, un mes cada vez.',
      },
    },
    {
      heading: 'Seguir entre dos fechas',
      steps: [
        'En el formulario de un ámbito o de un indicador, en **Cuándo se sigue**, elige **Entre dos fechas** y rellena **Desde**, **Hasta** o ambas, o elige **Durante una etapa de la vida** y la **Etapa de la vida**.',
        'Pulsa **Guardar**.',
      ],
      screenshot: {
        id: 'life-tracking-dates',
        alt: 'La parte Cuándo se sigue del formulario de un indicador: está elegido Durante una etapa de la vida, con la etapa Los años en Lisboa.',
        caption: 'Un indicador seguido durante una etapa de la vida.',
      },
      paragraphs: [
        'Los periodos fuera de las fechas no faltan: las cuadrículas los muestran rayados, sin campo, y solo los años que tocan las fechas. Un indicador solo se sigue mientras se sigue su ámbito.',
        'Las fechas tomadas de una etapa de la vida la siguen: cambia la etapa en tu perfil y se mueven con ella. Si eliminas la etapa, conservan sus últimas fechas.',
        'Un valor ya registrado fuera de las fechas se conserva, se muestra rayado y se puede seguir cambiando.',
      ],
    },
    {
      heading: 'Redefinir un indicador',
      steps: [
        'Para dar a un indicador con valores una nueva escala, tipo o frecuencia, pulsa su botón **Redefinir**.',
        'Cambia lo que necesites y elige el día en **Nueva definición desde el**.',
        'Pulsa **Redefinir**.',
      ],
      screenshot: {
        id: 'life-tracking-redefined',
        alt: 'La cuadrícula de Felicidad, puntuada sobre 5 desde marzo de 2026: los meses de 2025 y enero y febrero de 2026 muestran en gris puntuaciones sobre 10 de la Felicidad anterior, y la leyenda lo dice.',
        caption: 'Las puntuaciones anteriores, en gris, en su propia escala.',
      },
      paragraphs: [
        'El indicador anterior se archiva con sus valores, que conservan su escala y sus palabras, y termina el día antes. El nuevo ocupa su lugar y puede conservar su nombre.',
        'Cuando los dos se siguen con la misma frecuencia, la nueva cuadrícula muestra en gris los valores anteriores, antes del día en que empieza. Nunca se convierten a la nueva escala.',
      ],
    },
    {
      heading: 'Consulta tus puntuaciones',
      paragraphs: [
        'Bajo las cuadrículas de un ámbito, **Puntuaciones y gráficos** resume cada indicador a partir de los valores que registraste: su media desde el principio, este año y el anterior, y sus valores mínimo y máximo, con cuándo se alcanzaron. Una elección muestra la opción más frecuente; los textos no tienen puntuaciones.',
        'Las medias dejan fuera los periodos sin datos y los que no aplican. Los periodos fuera de las fechas de un indicador nunca cuentan como faltantes.',
        'Elige un indicador en **Puntuaciones de** para ver más: su **Mejor racha** y su **Peor racha** (periodos seguidos mejores o peores que su media, o con la mejor o la peor respuesta en un sí o no), y cuántos periodos tienen un valor, no aplican o faltan. Después vienen sus puntuaciones año por año y la proporción de periodos en cada valor, como el 40 % de los meses puntuados con 4.',
      ],
      screenshot: {
        id: 'life-tracking-scores',
        alt: 'Puntuaciones y gráficos del ámbito Salud: una tabla de medias de Felicidad, Peso, Noches y Paseo al aire libre, desde el principio, en 2026 y en 2025, con el mínimo y el máximo de cada uno, y después las puntuaciones de Felicidad: su media, mínimo y máximo, mejor y peor racha, y sus valores, periodos que no aplican y que faltan.',
        caption: 'Las medias de cada indicador, y uno en detalle.',
      },
    },
    {
      heading: 'Sigue un indicador en el tiempo',
      paragraphs: [
        'Cada indicador tiene un gráfico de sus valores con su media anual; los indicadores diarios y semanales se muestran mes a mes. Pulsa **Mostrar como tabla** para leer los mismos valores en una tabla, que los lectores de pantalla también siguen.',
        'En **Indicadores en la misma escala**, los indicadores de un ámbito que comparten escala, como todas las puntuaciones del 1 al 5, se dibujan juntos año por año, una línea cada uno, con su color, sus guiones y su marcador. Un indicador redefinido continúa el que reemplaza cuando ambos están en la misma escala y se siguen con la misma frecuencia; si no, el anterior conserva sus propias puntuaciones, que se muestran aparte.',
        'Las puntuaciones se calculan en tu dispositivo a partir de los valores de las cuadrículas, así que cambian en cuanto escribes. El modo tranquilo quita el número de valores, y el desenfoque de privacidad desenfoca las puntuaciones y los gráficos.',
      ],
      screenshot: {
        id: 'life-tracking-chart',
        alt: 'El gráfico de Felicidad a lo largo del tiempo, de enero de 2024 a abril de 2026: una línea de las puntuaciones mensuales entre 1 y 5, con huecos en los meses sin datos, y una línea discontinua de la media anual, con el botón Mostrar como tabla.',
        caption: 'Los valores de un indicador y su media anual.',
      },
    },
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
    {
      heading: 'Hacer el repaso',
      steps: [
        'En **Seguimiento vital**, pulsa **Repaso**.',
        'Escribe cada valor y pulsa `Intro` para pasar al siguiente. Cada valor se guarda en cuanto sales de él.',
      ],
      screenshot: {
        id: 'life-tracking-check-in',
        alt: 'El repaso del jueves 14 de mayo: el sueño de ayer aún vacío, luego el sueño y el paseo de hoy, la energía de la semana y la felicidad del mes, cada uno con las palabras que admite y un botón para añadir una nota. Cada periodo ofrece Copiar los valores del periodo anterior.',
        caption: 'Todo lo que toca rellenar en tus ámbitos, en un solo lugar.',
      },
      paragraphs: [
        'El repaso reúne todos los indicadores que tocan en tus ámbitos: los de hoy, de la semana, del mes, del trimestre y del año. Bajo **Aún vacío desde la última vez** aparecen los periodos justo anteriores que quedaron sin valor, como ayer o el mes pasado.',
        'Los campos admiten lo mismo que las tablas: un número, una palabra o `n/a` cuando el periodo no corresponde. Deja un campo vacío si no hay datos. Nunca se pide un periodo fuera de las fechas de un indicador o de su ámbito.',
        'Para dejar un indicador fuera del repaso, edítalo y desmarca **Pedirlo en el repaso**.',
      ],
    },
    {
      heading: 'Recibir un recordatorio del repaso',
      paragraphs: [
        'Al final del repaso, en **Recordatorio**, marca **Por correo**, **En mis dispositivos con recordatorios activados**, o ambos, y elige la hora. Llega a esa hora en tu zona horaria, configurada en **Perfil** › **Hora y calendario**.',
        'El recordatorio solo llega un día en que termina un periodo que sigues sin su valor: cada día para un indicador diario, el último día de tu semana para uno semanal, el último día del mes para uno mensual. En modo discreto, omite cuántos valores esperan. Un dispositivo lo recibe una vez activados allí los recordatorios en **Perfil**.',
      ],
    },
    {
      heading: 'Escribir una nota sobre un valor',
      steps: [
        'En el repaso, pulsa **Añadir una nota** bajo un valor; o, en la página de un ámbito, en **Notas**, pulsa **Escribir una nota** y elige el indicador y el periodo.',
        'Escribe lo que hubo detrás del valor y pulsa **Guardar la nota**.',
      ],
      screenshot: {
        id: 'life-tracking-notes',
        alt: 'Las Notas del ámbito Salud, dos entradas sobre la felicidad de mayo y la energía de una semana, y sus Entradas: las últimas entradas del diario Personal y de la etiqueta paseos, cada una con su día y el comienzo de su texto.',
        caption: 'Notas sobre valores, y las entradas que muestra un ámbito.',
      },
      paragraphs: [
        'Una nota se guarda como entrada privada de hoy, en el diario del ámbito si tiene uno, y se queda en tu diario. En el diario, la entrada enlaza con su valor; en la página del ámbito, cada nota abre su entrada. **Desvincular** quita el vínculo y conserva la entrada.',
      ],
    },
    {
      heading: 'Escribir una nota desde la cuadrícula',
      steps: [
        'En una cuadrícula, haz clic en un valor o llega a él con las flechas.',
        'Pulsa `Tab`: bajo la cuadrícula aparecen sus notas, con **Escribir una nota**.',
        'Escribe lo que había detrás del valor y pulsa **Guardar la nota**.',
      ],
      paragraphs: [
        'Un valor con notas lleva una marca en su esquina, y un lector de pantalla dice que tiene notas tras su nombre.',
      ],
    },
    {
      heading: 'Contar entradas con un contador',
      steps: [
        'En la página de un ámbito, pulsa **Añadir un indicador** y elige el tipo **Contador de entradas**.',
        'En **Lo que cuenta**, escribe etiquetas separadas por comas, grupos de personas, o marca personas que mencionas, y guarda.',
      ],
      screenshot: {
        id: 'life-tracking-counter',
        alt: 'Un ámbito Aire libre: la felicidad de enero, marcada con una nota, con su nota Paseo junto al río bajo la cuadrícula y Escribir una nota; después Días fuera, que cuenta las entradas con la etiqueta paseos o huerto, de 2 en enero a 9 en abril, escritos, y 2 en mayo, contados desde el diario.',
        caption: 'Un contador cuenta tus entradas; una nota se escribe desde cualquier celda.',
      },
      paragraphs: [
        'Cada periodo en el que escribiste cuenta tus entradas con una de las etiquetas, que mencionan a una de las personas o a alguien de uno de los grupos, cero cuando ninguna lo hace. Estas cuentas se ven en gris en la cuadrícula y no se escriben; cuentan en las puntuaciones y los gráficos como cualquier valor.',
        'Un periodo sin ninguna entrada, como un año anterior a tu diario, toma una cuenta que escribes. Las entradas bloqueadas cuentan una vez desbloqueadas, y las cápsulas del tiempo selladas nunca. El repaso nunca pide un contador, y fusionar a dos personas mantiene sus contadores.',
      ],
    },
    {
      heading: 'Escribir sobre un elemento de un registro',
      steps: [
        'En un registro, pulsa el botón de nota de un elemento: indica cuántas entradas hablan de él.',
        'Pulsa **Escribir sobre esto**, escribe y pulsa **Guardar la nota**.',
      ],
      paragraphs: [
        'La entrada es una entrada privada de hoy, en el diario del ámbito si tiene uno. En el diario, enlaza de vuelta al elemento; **Desvincular** quita el enlace y conserva la entrada.',
      ],
    },
    {
      heading: 'Ponerse al día y escribir una reflexión',
      steps: [
        'En el repaso, abre los periodos anteriores aún vacíos y rellena lo que recuerdes.',
        'Para partir de la última vez, pulsa **Copiar los valores del periodo anterior** junto a un periodo: cada campo vacío toma el valor del periodo anterior, para cambiarlo si hace falta.',
        'Al final, pulsa **Escribir una reflexión**, cambia el texto de la plantilla **Balance de vida** y pulsa **Guardar la reflexión**.',
      ],
      screenshot: {
        id: 'life-tracking-reflection',
        alt: 'El repaso: dos meses anteriores de felicidad aún vacíos, marzo y febrero, cada uno con un campo y Añadir una nota; después la Reflexión, con el texto de la plantilla Balance de vida listo para rellenar y Guardar la reflexión.',
        caption: 'Recupera los meses que faltan y termina con una reflexión.',
      },
      paragraphs: [
        'Los periodos anteriores llegan hasta enero del año pasado, 12 como mucho por indicador, el más reciente primero. La reflexión es una entrada privada de hoy, en tu diario predeterminado, con las etiquetas de la plantilla; sigue en la lista del repaso de hoy, y **Desvincular** conserva la entrada.',
      ],
    },
    {
      heading: 'Calcular un indicador a partir de otros',
      steps: [
        'En la página de un ámbito, pulsa **Añadir un indicador**, ponle nombre y elige el tipo **Calculado (fórmula)**.',
        'En **Fórmula**, escribe un corchete de apertura, [, para ver los indicadores del ámbito y toma uno con las flechas y Intro (o Tab), o escribe el comienzo de una función. Combínalos con + - * / y paréntesis: `ratio([Ahorro], [Ingresos]) * 100`.',
        'Comprueba los últimos valores en **Con tus valores hasta ahora** y guarda.',
      ],
      screenshot: {
        id: 'life-tracking-formula',
        alt: 'El formulario de un nuevo indicador, Tasa de ahorro, calculado en %: su fórmula ratio([Ahorro], [Ingresos]) * 100 a medio escribir, con la lista de indicadores del ámbito abierta, y debajo los últimos meses calculados, de 18,33 % en mayo a 14,29 % en febrero.',
        caption: 'Escribe [ para elegir un indicador; el resultado aparece mientras escribes.',
      },
      paragraphs: [
        'Las funciones son sum, average, min, max, count y last, que también leen un indicador que se sigue más a menudo como todos sus valores del periodo (el último saldo de un año: `last([Cuentas bancarias])`), ratio, change (desde el periodo anterior), previous, running (un total acumulado), round y abs. **Funciones**, bajo el campo, dice qué hace cada una.',
        'Si algo falla, el campo dice qué y en qué carácter mientras escribes: un indicador que el ámbito no tiene, un paréntesis que falta, una opción o un texto (no tienen número), o un indicador que se sigue más a menudo leído fuera de una de esas funciones.',
      ],
    },
    {
      heading: 'Leer los valores calculados',
      paragraphs: [
        'Un indicador calculado obtiene sus valores de los indicadores que lee, en cada periodo en que uno de ellos tiene valor: nunca los escribes, y cambian en cuanto cambia un valor que leen. Aparecen en gris en la cuadrícula, cuentan en las puntuaciones y los gráficos como cualquier número, y el repaso nunca los pide.',
        'Un periodo sin valor, o que no aplica, no da valor, salvo dentro de sum, average, min, max, count y last, que lo dejan fuera; una división entre cero tampoco da valor.',
        'Una fórmula lee los indicadores de todos tus ámbitos (ver más abajo). Un indicador que lee una fórmula conserva su tipo, su frecuencia y su resumen, y no se puede eliminar, mientras la fórmula lo lea; y una fórmula nunca se lee a sí misma, ni a través de otra. El ejemplo completo y Finanzas: lo básico traen fórmulas: masa magra, cambio de peso, tasa de ahorro, ahorro del año y patrimonio neto.',
      ],
      screenshot: {
        id: 'life-tracking-calculated',
        alt: 'Las cuadrículas de un ámbito Finanzas: Ingresos y Ahorro escritos cada mes de enero a mayo, y luego Tasa de ahorro (%), en gris y con color, calculada a partir de ellos: 15,79, 14,29, 17,5, 17,5 y 18,33.',
        caption: 'Los valores de una fórmula siguen a los que lee.',
      },
    },
    {
      heading: 'Resumir los valores de cada día y de cada semana',
      steps: [
        'Edita un indicador diario o semanal que guarde números (o añade uno) y elige cómo se resumen sus valores en **Resumen por meses y años**: **Media**, **Suma**, **Mínimo**, **Máximo**, **Último** o **Número de valores**.',
        'Guarda: la página del ámbito muestra el resumen por mes en una cuadrícula propia, y por año entre los indicadores anuales, de solo lectura, en gris y puntuado como cualquier indicador.',
      ],
      screenshot: {
        id: 'life-tracking-rollup',
        alt: 'La cuadrícula Pasos: suma por mes de un ámbito Salud para 2026, en gris: 242025 en enero, 228210 en febrero, 268190 en marzo, 266475 en abril y 120130 hasta ahora en mayo, los meses siguientes vacíos.',
        caption: 'Cada mes suma los días que contiene.',
      },
      paragraphs: [
        'Una semana cuenta en el mes y el año de su cuarto día, como la cuentan las cuadrículas. Un mes sin ningún valor no tiene ninguno, salvo un número de valores, que es cero.',
        'Una fórmula que se sigue con menos frecuencia lee sola un indicador con resumen, como su resumen del periodo: `[Pasos] / 1000` en una fórmula mensual da los pasos del mes en miles. Mientras una fórmula lo lea así, el indicador conserva su resumen.',
      ],
    },
    {
      heading: 'Alimentar un indicador desde un registro',
      steps: [
        'Añade un indicador a cualquier ámbito y elige el tipo **Desde un registro**, con la frecuencia con la que cuenta.',
        'En **Registro**, elige uno de tus registros, de este ámbito o de otro (el de otro ámbito lleva su nombre delante, como Viajes › Escapadas). En **En cada periodo**, deja **Contar los elementos** o suma uno de sus campos de número o importe.',
        'Guarda: cada periodo muestra cuántos elementos del registro empezaron en él, o la suma de su campo, entre los elementos hechos o en curso.',
      ],
      screenshot: {
        id: 'life-tracking-log-metric',
        alt: 'La cuadrícula anual de un ámbito Finanzas: Viajes (€) vale 1150 en 2024, escrito a mano, luego 2020 en 2025 y 420 en 2026, en gris, sumados desde los Gastos del registro Escapadas de Viajes, como dice la leyenda de debajo.',
        caption: 'Un año con escapadas suma sus gastos.',
      },
      paragraphs: [
        'Los deseos, los planes, los elementos abandonados y los que no tienen día quedan fuera. Un periodo sin ningún elemento en el registro toma un valor que escribes tú, como un año anterior al registro; el repaso nunca pide un indicador alimentado por un registro.',
        'Un registro, o un campo, que alimenta un indicador se queda mientras el indicador lo lea. En el ejemplo completo, los Viajes y las Compras anuales de Finanzas se alimentan de los registros Escapadas y Compras, cuando los añades con Viajes y Bienes.',
      ],
    },
    {
      heading: 'Leer los indicadores de otro ámbito en una fórmula',
      paragraphs: [
        'Una fórmula lee los indicadores de cualquiera de tus ámbitos: nombra el de otro ámbito tras su ámbito, como `[Finanzas › Ahorro] / [Pasos]`, o escribe [ para verlos, primero los del ámbito.',
        'Sus valores se calculan en la página del ámbito a partir de lo que lee, esté donde esté. Un ámbito cuyos indicadores lee una fórmula de otro ámbito, o cuyos registros alimentan el indicador de otro ámbito, no se puede eliminar mientras lo lean; y ninguna fórmula se lee a sí misma, ni a través de otros ámbitos.',
      ],
    },
    {
      heading: 'Mostrar las entradas de un ámbito',
      paragraphs: [
        'En la página de un ámbito, en **Entradas**, pulsa **Elegir el diario y las etiquetas** y elige un diario, etiquetas separadas por comas, o ambos. El ámbito muestra entonces tus últimas entradas de ese diario o con cualquiera de esas etiquetas, junto a sus indicadores, cada una abriéndose en el diario.',
        'Se omiten las entradas bloqueadas y las cápsulas del tiempo selladas, y las entradas siguen el desenfoque de privacidad.',
      ],
    },
  ],
  tips: [
    'En **Añadir desde una plantilla**, **Archivos de plantilla** guarda un ámbito o toda tu configuración en un archivo sin ningún valor, para compartirlo, y **Añadir desde un archivo de plantilla** añade un archivo recibido, por nombre, con **Deshacer** después.',
    'Al final del **Seguimiento vital**, **Exportar** descarga todo o un ámbito: **Valores (CSV)** en una forma que la importación de hojas de cálculo vuelve a leer, **Elementos de registros (CSV)**, o **Todo (JSON)** con tus ámbitos, indicadores y registros. Los valores calculados y contados se dejan fuera, porque se derivan de los demás.',
    'Las plantillas se escriben en el idioma de la aplicación en el momento de añadirlas. Sus indicadores de dinero van en € en español y en francés, y en $ en inglés: cambia la unidad del indicador si usas otra moneda.',
    'Tus valores siguen el desenfoque de privacidad y forman parte de la descarga de tus datos.',
  ],
  limits: [
    'Puedes tener hasta 50 ámbitos, 20 subámbitos y 100 indicadores en cada ámbito, y 50 escalas.',
    'Cada ámbito tiene hasta 20 registros, cada uno con hasta 30 campos y 5000 elementos.',
    'Un valor o un elemento de un registro tiene hasta 20 notas, una entrada es nota de 20 valores y elementos como mucho, y un ámbito muestra las entradas de un diario y de hasta 10 etiquetas.',
    'Un contador cuenta las entradas de hasta 10 etiquetas, 20 personas y 5 grupos, y el repaso de un día guarda hasta 20 reflexiones.',
    'Una fórmula tiene hasta 1000 caracteres, contando los nombres de los indicadores como sus números.',
    'Una hoja de cálculo para importar tiene hasta 5 MB, y una importación registra hasta 10 000 valores; un pegado, un relleno o una importación se puede deshacer mientras sigas en la página.',
  ],
};

export default article;
