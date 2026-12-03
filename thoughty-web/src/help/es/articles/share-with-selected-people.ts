import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'share-with-selected-people',
  category: 'sharing-and-social',
  title: 'Compartir una entrada con personas seleccionadas',
  summary: 'Deja que solo algunos de tus seguidores aprobados lean una entrada, uno a uno o mediante una lista guardada como «Familia».',
  route: '/journal',
  related: ['entry-visibility', 'follow-writers', 'followers-by-approval', 'share-in-a-message'],
  sections: [
    {
      heading: 'Elegir a las personas',
      steps: [
        'En el editor o en la edición de la entrada, pulsa **Compartir con personas seleccionadas**, el botón con dos personas junto al botón del candado. En una entrada guardada, abre **Más acciones** › **Compartir con personas seleccionadas**.',
        'Marca una de **Tus listas**, o personas en **Seguidores aprobados**, o ambas cosas.',
        'Pulsa **Compartir**. La entrada se vuelve azul cielo y aparece marcada como **Personas seleccionadas** en tu diario.',
      ],
      screenshot: {
        id: 'audience-dialog',
        alt: 'La ventana Compartir con personas seleccionadas: su regla, Tus listas con Amigos de paseo marcada (2 personas), Seguidores aprobados con maya y sam, y los botones Cancelar y Compartir.',
        caption: 'Una lista comparte la entrada con todos sus miembros a la vez.',
      },
    },
    {
      heading: 'Lo que ven tus lectores',
      paragraphs: [
        'Cada persona que elegiste encuentra la entrada en su feed con una pequeña marca **Compartida contigo**. Puede darle me gusta, comentarla, guardarla y recibir sus notificaciones, como con una entrada pública.',
        'A nadie se le avisa de que quedó fuera, y ningún lector ve a quién más elegiste. Solo tú ves la lista.',
        'Para cambiar quién la lee, vuelve a pulsar su botón de visibilidad azul cielo: cambia las personas, o pulsa **Hacer privada**.',
      ],
    },
    {
      heading: 'Guardar listas de seguidores',
      steps: [
        'Abre **Perfil** › **Entradas públicas** › **Listas de seguidores**.',
        'Pulsa **Nueva lista**, ponle un nombre y marca sus **Miembros**, y pulsa **Crear la lista**.',
      ],
      paragraphs: [
        'Cambiar una lista cambia quién lee cada entrada compartida con ella. Eliminar una lista pide confirmación antes, y sus miembros dejan de leer esas entradas salvo que también los eligieras uno a uno.',
      ],
    },
  ],
  tips: [
    'En el diario, selecciona varias entradas y pulsa **Compartir con personas seleccionadas** en la barra para compartirlas todas con las mismas personas.',
    'El chat con la IA que compartes bajo una entrada así lo leen las mismas personas, y nadie más.',
  ],
  limits: [
    'Solo puedes elegir a tus seguidores aprobados. Quien deja de seguirte, a quien quitas como seguidor o con quien hay un bloqueo en cualquier sentido deja de leer la entrada en el acto, y volver a seguirte no se la devuelve.',
    'Una entrada compartida así nunca cuenta en la clasificación y nunca se muestra a nadie sin sesión iniciada.',
    'La **Visibilidad predeterminada** de un diario solo ofrece privado o público: las personas seleccionadas se eligen entrada a entrada, o para varias a la vez desde **Seleccionar**.',
    'Mientras el uso compartido está en pausa, no se puede compartir nada nuevo así y las listas se ocultan. Las entradas ya compartidas conservan sus lectores.',
  ],
};

export default article;
