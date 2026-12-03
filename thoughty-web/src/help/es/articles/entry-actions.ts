import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'entry-actions',
  category: 'writing',
  title: 'Marcar como favorita, fijar, archivar o escuchar una entrada',
  summary: 'Los botones de cada entrada y su menú Más acciones: favoritas, entradas fijadas, el archivo, la lectura en voz alta y los enlaces.',
  route: '/journal',
  related: ['editing-and-history', 'select-entries', 'filters', 'recycle-bin', 'reading-comfort', 'link-entries'],
  sections: [
    {
      heading: 'Los botones de una entrada',
      steps: [
        '**Añadir a favoritas** (la estrella) marca una entrada que te encanta. El filtro **Favoritas** muestra entonces solo esas.',
        '**Fijar la entrada** (la chincheta) la mantiene arriba del diario, marcada como **Fijada**. **Desfijar la entrada** la devuelve a su día.',
        '**Escuchar** lee la entrada en voz alta. **Leer desde aquí** sigue con las entradas siguientes; pulsa **Dejar de escuchar** para parar.',
        '**Editar**, **Escribir una respuesta**, **Hablar de esta entrada** y **Reformular la entrada** están a su lado, y **Más acciones** (los tres puntos) reúne el resto.',
      ],
      paragraphs: [
        'Cada entrada muestra también cuántos minutos se tarda en leerla.',
      ],
    },
    {
      heading: 'Más acciones',
      paragraphs: [
        'El menú reúne lo que haces con menos frecuencia: abrir o compartir el enlace de la entrada, compartirla como imagen, en privado o con personas seleccionadas, imprimirla, poner un recordatorio para releerla, ver su historial, resumirla, empezar una entrada nueva a partir de ella, moverla o mostrarla en otros diarios, archivarla, bloquearla con tu PIN o eliminarla.',
      ],
      screenshot: {
        id: 'entry-more-actions',
        alt: 'Una tarjeta de entrada con su menú Más acciones abierto, que muestra Abrir el enlace permanente de la entrada, Compartir la entrada, Compartir como imagen, Compartir en privado…, Compartir con personas seleccionadas, Imprimir, Recordarme releerla…, Ver el historial, Resumir la entrada, Usar como punto de partida, Mover a un diario…, También en…, Archivar la entrada, Bloquear con PIN y Eliminar.',
        caption: 'Todo lo que puedes hacer con una entrada, en un solo menú.',
      },
    },
    {
      heading: 'Archivar una entrada',
      steps: [
        'Abre **Más acciones** y elige **Archivar la entrada**.',
        'La entrada sale del diario, que muestra las entradas **Activas** salvo que elijas otra cosa.',
        'Para volver a verla, pon el botón de archivo en **Archivadas** o **Todas**, y elige **Restaurar la entrada** en su menú.',
      ],
      paragraphs: [
        'Archivar oculta una entrada sin eliminarla: conserva su texto, sus archivos y su historial, y sus tareas pendientes siguen contando.',
      ],
    },
    {
      heading: 'Su enlace',
      paragraphs: [
        '**Abrir el enlace permanente de la entrada** abre el diario en esa entrada, con una dirección que puedes guardar en marcadores. **Compartir la entrada** la ofrece a través del menú para compartir de tu dispositivo, o copia el enlace donde no lo hay. El enlace solo se abre para ti, o para los miembros de un diario compartido en el que está la entrada: para que otra persona la lea, usa **Compartir en privado…**.',
      ],
    },
  ],
  tips: [
    'Tú eliges cuántas entradas pueden quedarse fijadas en **Perfil** › **Apariencia** › **Límite de entradas fijadas**: 3 salvo que lo cambies, hasta 20.',
    'La voz que lee en voz alta, y si lee las fechas, están en **Perfil** › **Apariencia**.',
    'Para archivar o eliminar muchas entradas a la vez, pulsa **Seleccionar** encima de la lista.',
  ],
  limits: [
    'Una vez alcanzado el límite, fijar otra entrada dice «Llegaste al límite de entradas fijadas. Desfija una primero.»',
    'Las entradas archivadas se dejan fuera del feed público y de un libro de tu diario.',
    'La lectura en voz alta usa las voces de tu navegador, que dependen de tu dispositivo y de sus idiomas.',
  ],
};

export default article;
