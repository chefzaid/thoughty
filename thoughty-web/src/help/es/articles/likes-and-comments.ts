import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'likes-and-comments',
  category: 'sharing-and-social',
  title: 'Dar me gusta y comentar',
  summary: 'Da me gusta a entradas y comentarios del feed, únete a la conversación bajo una entrada y elimina un comentario.',
  route: '/feed',
  related: ['comment-controls', 'the-feed', 'messages-notifications', 'report-an-entry'],
  sections: [
    {
      heading: 'Dar me gusta a una entrada o un comentario',
      paragraphs: [
        'Pulsa el corazón bajo una entrada, o bajo un comentario, para darle me gusta; vuelve a pulsarlo para retirarlo. El número de al lado cuenta los me gusta.',
      ],
    },
    {
      heading: 'Comentar',
      steps: [
        'Pulsa el botón de comentarios bajo la entrada. Indica cuántos hay.',
        'Escribe en **Escribe un comentario**, hasta 1000 caracteres.',
        'Pulsa **Publicar**.',
      ],
      screenshot: {
        id: 'feed-comments',
        alt: 'Una entrada de maya, Mañana de mercado, con 5 me gusta, los botones Guardar y Escribir sobre esto, y sus comentarios abiertos: uno de sam, ¡Guárdame algunas la próxima vez!, y el campo Escribe un comentario con el botón Publicar.',
        caption: 'Una entrada con sus comentarios abiertos.',
      },
    },
    {
      heading: 'Eliminar un comentario',
      paragraphs: [
        'El botón de la papelera elimina tu propio comentario, o cualquier comentario en tus propias entradas, después de que lo confirmes. Se elimina para todos.',
      ],
    },
  ],
  tips: [
    'Quien escribió la entrada recibe un aviso de tu comentario y de tu me gusta en su campana, y tú recibes los suyos en tus entradas.',
    'Mientras los comentarios de tu propia entrada, o de una que comentaste, están abiertos, los comentarios y me gusta nuevos aparecen en un segundo, sin volver a abrirla.',
    'Cuando un escritor compartió el chat con la IA de una entrada, **Chat con la IA compartido** bajo ella abre ese chat: dale me gusta y coméntalo de la misma forma. Su autor recibe un aviso en su campana, y puede eliminar cualquier comentario en él.',
  ],
  limits: [
    'No puedes dar me gusta a tus propias entradas ni a tus propios comentarios.',
    'El autor puede cerrar los comentarios, reservarlos a sus seguidores u ocultar un comentario.',
  ],
};

export default article;
