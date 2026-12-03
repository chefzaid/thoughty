import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'composer',
  category: 'writing',
  title: 'El editor, campo por campo',
  summary: 'Todo lo que puede llevar la caja de escritura de la parte de arriba del diario, y lo que hace cada botón.',
  route: '/journal',
  related: ['first-entry', 'markdown', 'attachments', 'focus-mode', 'moods', 'time-capsules', 'get-inspired', 'offline', 'templates', 'quick-capture', 'places', 'link-entries'],
  sections: [
    {
      heading: 'Los campos',
      paragraphs: [
        'Solo hacen falta el texto y una etiqueta. Todo lo demás es opcional.',
      ],
      steps: [
        '**Elige una plantilla** llena el editor con las preguntas de una plantilla. **Guardar la plantilla** guarda lo que escribiste como plantilla propia.',
        '**Título (opcional)**: una línea, de hasta 200 caracteres.',
        '**¿Qué tienes en mente?**: tu texto. La caja crece a medida que escribes.',
        '**Estado de ánimo (opcional)**: de **Muy bajo** a **Muy bueno**, y **Emociones (opcional)**: hasta diez palabras, elegidas de la lista o escritas por ti.',
        'La fecha, la de hoy salvo que la cambies, y una hora. **Ahora** pone la hora actual.',
        '**etiquetas...**: escribe una etiqueta y pulsa `Intro`. Las etiquetas que ya usaste se te proponen mientras escribes.',
      ],
      screenshot: {
        id: 'composer-overview',
        alt: 'El editor con el menú de plantillas, un título, el texto de la entrada, los botones de estado de ánimo de Muy bajo a Muy bueno, los campos de fecha, hora y etiquetas, y la fila de botones que termina en Guardar.',
        caption: 'El editor, con un título, un estado de ánimo y una etiqueta.',
      },
    },
    {
      heading: 'Los botones',
      steps: [
        '**MD** cambia entre texto sin formato y Markdown.',
        '**Escribir en modo concentración** abre un editor a pantalla completa.',
        '**Dictar** escribe lo que dices, en los navegadores que lo permiten.',
        '**Adjuntar archivos** añade imágenes, grabaciones, videos, PDF y archivos de texto.',
        '**También en…** muestra la nueva entrada también en otros diarios, además de en el que escribes.',
        'El botón del candado elige quién puede leer la entrada: **Privado**, o **Público** cuando el uso compartido público está activado.',
        'El botón de las dos personas, **Compartir con personas seleccionadas**, solo deja leerla a los seguidores aprobados que elijas.',
        '**Sacar una tarjeta** te da una pregunta escrita a mano sobre la que escribir. Sin IA.',
        '**Guardar** añade la entrada a tu diario.',
      ],
    },
    {
      heading: 'Tu borrador se conserva',
      paragraphs: [
        'Mientras escribes, el editor guarda tu borrador. Una pequeña nota junto a **Guardar** dice **Borrador guardado**.',
        'Abre Thoughty en otro dispositivo: un editor vacío te ofrece retomar tu borrador, con **Seguir** o **Descartar**.',
      ],
    },
  ],
  tips: [
    'Escribe `[[2026-05-12]]` para enlazar a las entradas de otro día, `[[2026-05-12#1@maya]]` para la entrada de un coautor en un diario compartido, y `@nombre` para mencionar a alguien.',
    '**Sellar como cápsula del tiempo** oculta la entrada hasta el día que elijas y luego te la envía por correo.',
    'Con **Lugares en las entradas** activado en **Perfil** › **Apariencia**, el editor tiene además un campo **Lugar**.',
  ],
  limits: [
    '**Etiquetar automáticamente**, **Reformular** e **Inspírate** usan IA. Solo aparecen si la IA está activada en el servidor y para el diario en el que escribes.',
    'El borrador guarda el texto, el título, las etiquetas, el formato, el estado de ánimo y las emociones. La fecha, la hora, la visibilidad y los archivos se quedan en el dispositivo que usaste.',
  ],
};

export default article;
