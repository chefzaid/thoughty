import type { HelpCategory, HelpCategoryId } from '../types.ts';

/** Each topic's title, line and page text, in Spanish. */
const categories: Record<HelpCategoryId, HelpCategory> = {
  'getting-started': {
    title: 'Primeros pasos',
    summary: 'Crea tu cuenta, oriéntate y escribe tu primera entrada.',
    intro: [
      'Thoughty es un diario privado. Todo lo que escribes es privado, salvo que decidas compartirlo.',
      'Estos artículos te llevan desde el registro hasta tu primera entrada guardada.',
    ],
  },
  writing: {
    title: 'Escribir y el diario',
    summary: 'El editor y sus plantillas, las notas rápidas, Markdown y las tareas, los archivos, los lugares, los enlaces entre entradas, la edición y la papelera.',
    intro: [
      'Escribes en el editor de la parte de arriba de **Escritura** › **Diario**, y tus entradas aparecen debajo, de la más reciente a la más antigua.',
      'Cada entrada tiene una fecha, un texto y al menos una etiqueta, y puede tener un título, una hora, un estado de ánimo, emociones y archivos.',
      'Los botones de cada entrada la marcan como favorita, la fijan, la archivan o la leen en voz alta, y **Seleccionar**, encima de la lista, actúa sobre varias entradas a la vez.',
    ],
  },
  'diaries-and-tags': {
    title: 'Diarios y etiquetas',
    summary: 'Diarios separados para cada parte de tu vida, y etiquetas para volver a encontrarlo todo.',
    intro: [
      'Los diarios separan distintos hilos de escritura, como lo personal, los viajes o el trabajo. Las etiquetas dicen de qué trata una entrada, en todos tus diarios.',
      'Gestionas ambos en **Datos**: **Gestionar diarios** y **Etiquetas**.',
    ],
  },
  'search-and-filters': {
    title: 'Búsqueda y filtros',
    summary: 'Encuentra cualquier entrada por sus palabras, etiquetas, fecha, estado de ánimo, personas o una etapa de tu vida.',
    intro: [
      'La barra encima de la lista del diario busca en tus títulos, textos y etiquetas. Ignora los acentos y encuentra otras formas de una palabra. Usa `"frases exactas"`, `-palabra` para dejar fuera una palabra, y `OR`.',
      'Los filtros de al lado (etiquetas, fecha, estado de ánimo, favoritas, entradas archivadas, etapas de la vida y personas) se combinan todos. **Búsquedas guardadas** guarda una combinación con un nombre, y **Lista** / **Calendario** muestra el resultado como lista o como cuadrícula del mes.',
      '**Significado** encuentra entradas por la idea en vez de por la palabra, con IA.',
    ],
  },
  'highlights-and-memories': {
    title: 'Momentos destacados y recuerdos',
    summary: 'Redescubre entradas antiguas: un día como hoy, una entrada al azar, cápsulas del tiempo y recordatorios para releer.',
    intro: [
      '**Momentos destacados**, entre las herramientas del diario, reúne lo que merece releerse hoy: las cápsulas del tiempo que acaban de abrirse, los cumpleaños y aniversarios, las entradas que pediste releer, las entradas de este día en años anteriores y una entrada al azar.',
      '**Leer** abre las entradas que muestra el diario en un lector tranquilo, como un libro.',
      'Algunas de estas cosas también pueden llegarte por correo si las activas en **Perfil**: un día como hoy, un resumen mensual, el resumen del año y un recordatorio de escritura.',
    ],
  },
  'stats-and-moods': {
    title: 'Estadísticas y estados de ánimo',
    summary: 'Tu escritura en cifras, tus estados de ánimo a lo largo del tiempo y el resumen de tu año.',
    intro: [
      '**Análisis** › **Estadísticas** muestra cuánto y cuándo escribes, tus rachas y récords, las etiquetas que usas, las palabras que más usas y tus estados de ánimo a lo largo del tiempo. Los estados de ánimo salen de lo que anotas en tus entradas, sin IA.',
      '**Análisis** › **Resumen del año** compara un año de escritura con el anterior.',
      '**Análisis** › **Seguimiento vital**, una vez activado en **Perfil** › **Apariencia**, sigue los ámbitos de tu vida con tus propias puntuaciones y cifras.',
      'El modo tranquilo (**Perfil** › **Apariencia**) oculta las cifras que miden cuánto escribes.',
    ],
  },
  ai: {
    title: 'Funciones de IA',
    summary: 'Ayuda opcional de la IA, tu propia clave o tu propio modelo, y cómo mantener un diario lejos de ella.',
    intro: [
      'Todas las funciones de IA son opcionales, y la mayoría solo se ejecuta cuando la pides: sugerencias de etiquetas, reformulación, resúmenes, un chat sobre una entrada, búsqueda por significado, duplicados, análisis y ayuda con los libros.',
      'En **Perfil** › **Configuración de la IA** puedes añadir tu propia clave y elegir modelos. Cada diario tiene su propia opción de **IA** en **Gestionar diarios**: **Activada**, **Desactivada**, **Preguntar cada vez** o **Solo mi propio modelo**, que envía la IA del diario a un servidor de modelos que tú gestionas y transcribe sus grabaciones en tu dispositivo.',
      'El servidor puede desactivar la IA para todos. El dictado en directo y las tarjetas de preguntas no necesitan IA.',
    ],
  },
  'books-and-memoir': {
    title: 'Libros y memorias',
    summary: 'Responde cada semana a una pregunta sobre tu vida y convierte tus entradas en un libro.',
    intro: [
      '**Escritura** › **Memorias** te hace una pregunta por semana sobre tu vida, capítulo a capítulo. Puedes responder por escrito o de viva voz.',
      'El conversor de libros, en **Datos** › **Importar/Exportar**, convierte un diario, una búsqueda guardada o las entradas que elijas en un libro: PDF, EPUB, HTML o Markdown, con capítulos, portada y prosa de IA opcional.',
    ],
  },
  'import-and-export': {
    title: 'Importar y exportar',
    summary: 'Trae entradas desde archivos y otras apps, expórtalas y sincronízalas con un almacenamiento en la nube.',
    intro: [
      '**Datos** › **Importar/Exportar** exporta tus entradas en TXT, JSON, Markdown, CSV, PDF, EPUB, HTML o una carpeta Markdown, e importa archivos TXT, JSON y Markdown.',
      'También importa desde Day One, Journey, las notas diarias de Obsidian y Logseq y Google Keep, importa un calendario, guarda notas sobre un libro que lees y puede sincronizarse con Google Drive, OneDrive o Dropbox de forma programada.',
      '**Perfil** tiene una descarga de todos tus datos.',
    ],
  },
  'sharing-and-social': {
    title: 'Compartir, feed y social',
    summary: 'Entradas públicas, el feed, los seguidores, los comentarios y los enlaces privados para compartir.',
    intro: [
      'Una entrada es privada hasta que la haces **Pública** o la compartes con **Personas seleccionadas**. Las entradas públicas aparecen en **Social** › **Feed**, donde otras personas pueden darles me gusta y comentarlas.',
      '**Más acciones** en una entrada también ofrece un enlace privado para una persona, y una imagen de la entrada para publicarla en otro sitio.',
      'El servidor puede pausar el uso compartido. Las entradas que ya son públicas siguen siéndolo.',
    ],
  },
  messages: {
    title: 'Mensajes',
    summary: 'Escribe en privado a las personas que sigues y que te siguen.',
    intro: [
      '**Social** › **Mensajes** reúne tus conversaciones, de tú a tú o en grupo, con escritores que sigues y que te siguen.',
      'En **Perfil** también puedes aceptar solicitudes de mensajes de escritores a los que no sigues.',
    ],
  },
  'privacy-and-account': {
    title: 'Privacidad, seguridad y cuenta',
    summary: 'Tu perfil, la contraseña, el inicio de sesión en dos pasos, el bloqueo con PIN, el desenfoque y la eliminación de la cuenta.',
    intro: [
      'Tus ajustes están en **Perfil**: tu nombre y tu foto, la apariencia y el idioma, la contraseña, los códigos de dos pasos por correo, las sesiones activas, la actividad de la cuenta, los tokens de acceso, la descarga de tus datos y la eliminación de la cuenta.',
      'Para la privacidad de un vistazo: **Desenfocar el texto de las entradas** oculta el texto de las entradas en pantalla, y un PIN puede bloquear un diario o una entrada.',
    ],
  },
  'notifications-and-emails': {
    title: 'Notificaciones y correos',
    summary: 'La campana del menú y los correos que puedes elegir recibir.',
    intro: [
      'La campana del menú te avisa de los comentarios, los me gusta, los nuevos seguidores y las solicitudes de seguimiento, los mensajes sin leer y las decisiones de moderación sobre tus entradas.',
      'Todos los correos que no son los de tu propia cuenta están desactivados hasta que los activas en **Perfil**: un día como hoy, un resumen mensual, el resumen del año, un recordatorio de escritura y la pregunta semanal de las memorias. Cada uno tiene un enlace para dejar de recibirlo.',
    ],
  },
  moderation: {
    title: 'Moderación y reportes',
    summary: 'Reporta una entrada del feed, y lo que pasa después.',
    intro: [
      'En el feed, el menú junto al nombre de otro escritor permite reportar una entrada. Un administrador revisa cada reporte y decide qué hacer.',
      'Si una decisión te afecta, la campana te avisa, con una forma de apelar.',
    ],
  },
  troubleshooting: {
    title: 'Solución de problemas y preguntas',
    summary: 'Escribir sin conexión, una función que falta, correos que no llegan y otras preguntas frecuentes.',
    intro: [
      'Thoughty sigue funcionando sin conexión una vez que lo has abierto en línea: tu borrador se queda en el dispositivo y se guarda en cuanto se puede volver a conectar con Thoughty.',
      'Si falta una función que esperabas, puede que esté desactivada en tu servidor, o para el diario en el que estás. Si un correo no llega, revisa tu carpeta de spam y que tu dirección esté verificada.',
    ],
  },
};

export default categories;
