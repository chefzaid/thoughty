import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'for-admins',
  category: 'moderation',
  title: 'Para administradores: moderación, IA y configuración de la aplicación',
  summary: 'Decide sobre las entradas reportadas, levanta una restricción, elige el modelo de IA de cada tarea, sigue el uso de la IA, desactiva la IA para un escritor y publica un anuncio, pon Thoughty en solo lectura o cambia sus límites.',
  route: '/admin/moderation',
  related: ['report-an-entry', 'moderation-decisions', 'appeal-a-decision', 'ai-not-available', 'read-only-maintenance'],
  sections: [
    {
      heading: 'Los reportes',
      paragraphs: [
        'Los administradores encuentran el menú **Administración** en la navegación. **Administración** › **Moderación** muestra las entradas con reportes abiertos, las más graves primero, cada una con su texto y su escritor, los **Motivos indicados**, cuántos lectores la reportaron, la **Revisión previa con IA** de cada reporte y las notas de los lectores, nunca quién reportó.',
      ],
      screenshot: {
        id: 'moderation-page',
        alt: 'Una entrada de ines reportada: Gravedad baja, Reportada por 2 lectores, Pública; su texto; Motivos indicados (Spam: 2); la revisión previa con IA de cada reporte, uno sin revisar; una nota de un lector; y la Decisión con Confirmar los reportes elegido, Motivo que se le indica al escritor, las Medidas y el botón Confirmar.',
        caption: 'Una entrada reportada, lista para una decisión.',
      },
    },
    {
      heading: 'Decidir',
      steps: [
        'Elige **Desestimar los reportes** o **Confirmar los reportes**.',
        'Para confirmarlos, elige el **Motivo que se le indica al escritor** y una o varias acciones: **Pedir al escritor que la haga privada** antes de una fecha, ocultarla o retirarla **En el feed**, **Suspender la opción de compartir del escritor** hasta una fecha, o **Quitar para siempre al escritor la opción de compartir**.',
        'Pulsa **Confirmar** o **Desestimar**.',
      ],
      paragraphs: [
        'Cada decisión se registra con el administrador que la tomó, y al escritor se le avisa en su campana.',
      ],
    },
    {
      heading: 'Levantar una restricción',
      steps: [
        'En **Escritores con restricciones**, busca al escritor.',
        'Pulsa **Levantar la restricción** y escribe por qué, por ejemplo una apelación aceptada. La nota se queda en el registro de moderación, solo para los administradores.',
      ],
      paragraphs: [
        'El escritor puede volver a compartir en el acto, y se le avisa. Las entradas que la moderación ocultó o retiró siguen ocultas.',
      ],
    },
    {
      heading: 'Elegir el modelo de IA de cada tarea',
      paragraphs: [
        '**Administración** › **Modelos de IA** muestra cada tarea de IA, para qué se usa, el modelo con el que funciona para los escritores que no eligieron uno propio y de dónde viene ese modelo: un **Cambio del administrador**, la configuración del servidor o el **Valor predeterminado integrado**.',
      ],
      steps: [
        'Escribe el ID de OpenRouter del modelo en el campo de la tarea, como `openai/gpt-4o-mini`, y pulsa **Guardar**.',
        'Para volver a la configuración del servidor, pulsa **Quitar el cambio**.',
      ],
      screenshot: {
        id: 'admin-ai-models',
        alt: 'La tarea Chat en la página Modelos de IA: Cambio del administrador; se usa para el chat sobre una entrada y sobre varias entradas; En vigor anthropic/claude-3.5-haiku, establecido por robin, con openai/gpt-4o-mini del servidor sin el cambio; una nota de que el modelo propio de un escritor va primero; el campo del modelo con Guardar y Quitar el cambio.',
        caption: 'Una tarea cuyo modelo eligió un administrador.',
      },
    },
    {
      heading: 'Seguir el uso de la IA',
      paragraphs: [
        '**Administración** › **Uso de la IA** muestra las llamadas de IA, los tokens y el costo de los últimos 7, 30 o 90 días, por modelo, por tarea (como **Etiquetas**, **Chat** o **Revisión previa de reportes**), por clave (la del servidor, o las propias de los escritores) y para los escritores que más tokens usaron, identificados solo por su nombre de usuario y su ID, nunca por nada de lo que escribieron.',
        'El costo es el que informó el proveedor de IA. Las llamadas hechas antes de que Thoughty registrara la tarea de cada llamada aparecen como **Sin registrar**. La revisión previa de reportes se ejecuta con la clave del servidor sin ningún escritor, así que cuenta por modelo, por tarea y por clave, nunca entre los escritores.',
      ],
      screenshot: {
        id: 'admin-ai-usage',
        alt: 'La página Uso de la IA de los últimos 30 días: los totales de llamadas de IA, tokens de entrada, tokens de respuesta y costo, luego la tabla Por modelo con dos modelos y la tabla Por tarea con Etiquetas, Chat, Reformulación, Resúmenes, Tono y estado de ánimo, Revisión previa de reportes y Sin registrar, cada una con sus llamadas, sus tokens y su costo.',
        caption: 'Treinta días de uso de la IA, por modelo y por tarea.',
      },
    },
    {
      heading: 'Desactivar la IA para un escritor',
      steps: [
        'Abre **Administración** › **Acceso a la IA**. En **Buscar a un escritor**, escribe su nombre de usuario o su ID y pulsa **Buscar**, o sigue su nombre desde **Escritores con más tokens** en la página de uso.',
        'Pulsa **Desactivar la IA** y escribe por qué. La nota se queda en el registro de administración, solo para los administradores.',
        'Para devolvérsela, pulsa **Volver a activar la IA** a su lado en **Escritores con la IA desactivada**, de nuevo con una nota.',
      ],
      paragraphs: [
        'Sus peticiones de IA se rechazan en el acto, también con su propia clave, y sus entradas se guardan sin etiquetas de IA. Se le avisa en su campana, nunca de quién ni por qué. Cada cambio se registra con el administrador que lo hizo.',
      ],
      screenshot: {
        id: 'admin-ai-access',
        alt: 'Escritores con la IA desactivada en la página Acceso a la IA: maya, IA desactivada desde una fecha, con la nota del administrador y el botón Volver a activar la IA.',
        caption: 'Un escritor cuya IA desactivó un administrador.',
      },
    },
    {
      heading: 'Publicar un anuncio',
      paragraphs: [
        '**Administración** › **Configuración de la aplicación** reúne lo que todos los escritores ven y pueden hacer. En **Anuncio**, escribe un mensaje breve en inglés, francés o español, o en varios, elige **Información** o **Advertencia**, y un final opcional. La **Vista previa** lo muestra como lo ven los escritores en cada idioma: un escritor cuyo idioma se deja vacío lee el inglés, o si no otro idioma escrito.',
      ],
      steps: [
        'Pulsa **Publicar**. Todos los escritores con sesión iniciada lo ven arriba de la aplicación hasta que lo cierran, pasa su final o pulsas **Retirar**.',
        'Volver a publicar lo reemplaza, y lo muestra de nuevo a los escritores que cerraron el anterior.',
      ],
    },
    {
      heading: 'Poner Thoughty en solo lectura',
      paragraphs: [
        'Durante una migración de la base de datos, pulsa **Poner Thoughty en solo lectura** en **Mantenimiento de solo lectura**, con un mensaje opcional, como cuándo debería terminar. Los escritores pueden seguir iniciando sesión, leyendo y descargando, pero se rechaza cualquier guardado, un aviso se lo indica, y los correos y recordatorios en segundo plano esperan. Pulsa **Quitar el modo de solo lectura** cuando termines: tus propios ajustes siguen funcionando mientras tanto. Cada servidor sigue el cambio en menos de medio minuto.',
      ],
    },
    {
      heading: 'Cambiar un límite',
      paragraphs: [
        'En **Límites**, cada límite muestra el valor en vigor, su valor predeterminado y los valores mínimo y máximo permitidos: el archivo y el video más grandes, los dispositivos con el recordatorio de escritura, los escritores de un grupo o de un diario compartido, y las invitaciones a diarios compartidos y las solicitudes de mensaje que un escritor puede enviar en una hora.',
      ],
      steps: [
        'Escribe el nuevo valor y pulsa **Guardar**, o pulsa **Restablecer el valor predeterminado**.',
        'Un límite solo se aplica a las acciones nuevas: bajar uno nunca elimina ni oculta lo que los escritores ya tienen.',
      ],
    },
  ],
  limits: [
    'Cada cambio en **Configuración de la aplicación** se registra con el administrador que lo hizo y la nota opcional, que solo leen los administradores.',
    'Una suspensión y una prohibición no se pueden elegir a la vez.',
    'La página de moderación sigue disponible mientras el uso compartido está en pausa.',
    'Un modelo que un escritor eligió para una tarea en su **Configuración de la IA** va antes que la elección del administrador para esa tarea.',
    'Desactivar la IA para un escritor deja su cuenta, su diario y su uso compartido como están.',
  ],
};

export default article;
