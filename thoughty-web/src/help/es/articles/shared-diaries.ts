import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'shared-diaries',
  category: 'diaries-and-tags',
  title: 'Escribir un diario en compañía',
  summary: 'Comparte un diario con escritores que sigues y que te siguen: todos escriben en él, y cada entrada conserva quién la escribió.',
  route: '/diaries',
  related: ['diaries', 'editing-and-history', 'search-entries', 'meaning-search', 'calendar-view', 'highlights', 'read-like-a-book', 'tags', 'stats-overview', 'make-a-book', 'export-entries', 'import-files', 'recycle-bin', 'mute-and-block', 'download-your-data', 'delete-account'],
  sections: [
    {
      heading: 'Compartir uno de tus diarios',
      steps: [
        'Abre **Datos** › **Gestionar diarios**.',
        'En el diario, pulsa **Compartir** (las dos personas).',
        'En **Persona que invitar**, elige un escritor y pulsa **Invitar**. Solo se proponen los escritores que te siguen y a los que sigues.',
        'El escritor recibe el aviso en sus notificaciones y en **Gestionar diarios**, y elige **Aceptar** o **Rechazar**. Hasta entonces aparece como **Invitado**.',
      ],
      paragraphs: [
        'Un diario admite 20 escritores como máximo, contándote a ti y las invitaciones pendientes, salvo que los administradores de tu servidor fijen otro número.',
      ],
      screenshot: {
        id: 'shared-diary-members',
        alt: 'Gestionar diarios con los escritores del diario Huerto abiertos, bajo un enlace a cómo funcionan los diarios compartidos: robin (tú) como Propietario, maya como Coautor y sam como Invitado, con los botones Quitar y Cancelar la invitación y la lista Persona que invitar.',
        caption: 'Los escritores de un diario, y la invitación que espera respuesta.',
      },
    },
    {
      heading: 'Escribir juntos',
      paragraphs: [
        'Un diario compartido aparece en las pestañas de diarios de cada miembro, marcado con dos personas. Sus entradas son las de todos los miembros, y cada una muestra quién la escribió.',
        'Cada miembro puede escribir, editar, eliminar y restaurar cualquier entrada del diario, y añadir o quitar sus imágenes y grabaciones. Cada entrada conserva quién la escribió, y su **Historial** muestra quién hizo cada cambio.',
        'Una imagen o una grabación que añades a la entrada de otro miembro pasa a formar parte de esa entrada: pertenece a quien la escribió, como las palabras que añades, y se queda con la entrada.',
        'Mientras tu diario está abierto, las entradas que otros miembros escriben, cambian o eliminan aparecen al momento, sin recargar la página.',
        'Solo quien escribió una entrada decide quién la lee: la edición de otro miembro la mantiene privada, pública o compartida con las mismas personas. El lugar donde se escribió, su recordatorio, sus enlaces para compartir y la IA que se le aplica también siguen siendo de quien la escribió.',
      ],
      screenshot: {
        id: 'shared-diary-journal',
        alt: 'Dos entradas del diario compartido Huerto en el diario, una escrita por maya y otra escrita por ti, cada una con la foto y el nombre de quien la escribió.',
        caption: 'Cada entrada de un diario compartido muestra quién la escribió.',
      },
    },
    {
      heading: 'Encontrar y enlazar las entradas compartidas',
      paragraphs: [
        '**Todos los diarios**, la búsqueda por palabras, la búsqueda por **Significado** y el calendario incluyen las entradas de los diarios compartidos contigo, y cada una muestra quién la escribió.',
        'Un enlace a una entrada de un diario compartido la abre en ese diario.',
        'Cada escritor numera sus propias entradas de un día. Para enlazar a la entrada de otro miembro, añade su nombre: `[[2026-11-21#1@maya]]`. **Escribir una respuesta** en su entrada lo escribe por ti, y los **Enlaces entrantes** de la entrada muestran las entradas de los miembros que enlazan a ella.',
      ],
    },
    {
      heading: 'Releer y marcar tareas juntos',
      paragraphs: [
        '**Momentos destacados** (su **Pensamiento al azar** y **Un día como hoy**), las relecturas amables después de un día difícil, el lector, **Entrada al azar** y **Escritura** › **Tareas** también incluyen las entradas de los diarios compartidos contigo, y cada una muestra quién la escribió. Sus cápsulas, sus recordatorios y sus personas siguen siendo de cada escritor.',
        'Cualquier miembro puede marcar cualquier tarea de un diario compartido, desde **Tareas** o desde la propia entrada. **Tareas** muestra los diarios compartidos contigo entre sus pestañas.',
        'En **Datos** › **Etiquetas**, cada etiqueta cuenta también las entradas de tus coautores que la llevan. Cambiar el nombre de una etiqueta o eliminarla solo cambia tus propias entradas: las entradas de tus coautores conservan sus etiquetas, las de cada escritor. Una etiqueta que solo usan tus coautores no se puede renombrar ni eliminar ahí, aunque aún puedes darle un color y una categoría, o cambiarla en una entrada.',
      ],
    },
    {
      heading: 'Estadísticas, libros y exportaciones del diario completo',
      paragraphs: [
        '**Estadísticas** y **Datos** › **Importar/Exportar** muestran los diarios compartidos contigo entre sus pestañas.',
        'Elige un diario compartido en **Estadísticas** para contarlo entero: todas las entradas de los miembros que puedes leer, con los escritores del diario aparte, cuántas entradas y palabras escribió cada uno. Tu racha, tus objetivos, tus récords personales y los análisis de IA siguen contando solo tus propias entradas.',
        'Solo el propietario exporta un diario compartido entero o hace un libro con él: sus exportaciones y sus libros incluyen todas las entradas de los miembros que el propietario puede leer, y cada una dice quién la escribió. Las entradas selladas y bloqueadas de los otros miembros se quedan fuera, igual que los lugares donde las escribieron. Ninguna IA teje ni presenta un libro así, y un libro guardado de este tipo no se puede compartir por enlace.',
        'Las exportaciones y los libros de un coautor de un diario compartido incluyen sus propias entradas en él. También puede importar en él: lo que importa es suyo y empieza siendo privado.',
        'La sincronización en la nube, el correo de un día como hoy, el resumen mensual y tu resumen del año se limitan a tus propias entradas; las que escribiste en diarios compartidos están incluidas cuando abarcan todos tus diarios.',
      ],
      screenshot: {
        id: 'shared-diary-stats',
        alt: 'Las estadísticas del diario compartido Huerto: la tarjeta Escritores de Huerto muestra a maya y a robin (tú), cada uno con una entrada y sus palabras, bajo una nota que indica que la racha, los objetivos, los récords personales y los análisis de IA cuentan solo tus propias entradas.',
        caption: 'Las estadísticas de un diario compartido lo cuentan entero, con la parte de cada escritor.',
      },
    },
    {
      heading: 'Lo que elige el propietario',
      paragraphs: [
        'La opción de IA de un diario compartido es de su propietario y se aplica a las entradas de todos los miembros: **Compartidos contigo** en **Gestionar diarios** la muestra. Cuando su plantilla inicial es una de las propias de Thoughty, tus entradas nuevas allí también empiezan con ella; una plantilla que creó el propietario sigue siendo suya.',
        'Tus entradas nuevas en un diario compartido contigo empiezan siendo privadas, elija lo que elija el propietario para las suyas.',
      ],
    },
    {
      heading: 'Quitar a un escritor o salir de un diario',
      paragraphs: [
        'El propietario puede **Cancelar la invitación** o **Quitar** a un coautor. Las entradas que escribió ese escritor se quedan en el diario, como del propietario, y pasan a ser privadas.',
        'Un coautor sale desde **Compartidos contigo** en **Gestionar diarios** con **Salir**. Sus entradas se quedan en el diario, que pertenece a su propietario, y deja de verlas: pulsa antes **Exportar mis entradas** para guardar una copia.',
      ],
    },
  ],
  tips: [
    'Tus otros diarios solo muestran lo que escribiste tú, igual que tu racha, tus objetivos y las estadísticas, los libros y las exportaciones de todos tus diarios.',
    'Las entradas bloqueadas y las cápsulas del tiempo selladas de otro miembro nunca se te muestran, ni las entradas de un escritor que alguno de los dos bloqueó.',
    'Una entrada eliminada de un diario compartido espera en la papelera de cada miembro, que puede restaurarla.',
  ],
  limits: [
    'Tu diario predeterminado, un diario bloqueado y el diario de tus memorias no se pueden compartir, y un diario compartido no se puede bloquear, hacer predeterminado ni contener tus memorias.',
    'Bloquear a un escritor lo saca de tus diarios y a ti de los suyos.',
    'La búsqueda por **Significado** solo envía las entradas de otro miembro a la IA con la clave propia de Thoughty, nunca con una clave de OpenRouter tuya.',
    'Cuando el propietario elimina el diario o su cuenta, las entradas de cada coautor van al diario predeterminado de ese coautor.',
  ],
};

export default article;
