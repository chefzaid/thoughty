import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'comment-controls',
  category: 'sharing-and-social',
  title: 'Elegir quién comenta, y ocultar o fijar un comentario',
  summary: 'En tus entradas públicas, acepta comentarios de todos, de tus seguidores o de nadie, y mantén el orden en la conversación.',
  route: '/feed',
  related: ['likes-and-comments', 'mute-and-block', 'report-an-entry'],
  sections: [
    {
      heading: 'Quién puede comentar',
      steps: [
        'En el feed, abre **Mis entradas públicas** y abre los comentarios de tu entrada.',
        'Elige en **Quién puede comentar**: **Todos**, **Tus seguidores** o **Nadie (cerrados)**.',
      ],
      paragraphs: [
        'Los comentarios cerrados se pueden seguir leyendo, pero nadie, tú incluido, puede añadir uno. A los lectores que no pueden comentar se les dice por qué en lugar de mostrarles el campo.',
      ],
      screenshot: {
        id: 'comment-controls',
        alt: 'Los comentarios de la entrada de robin: Quién puede comentar en Todos, el comentario de maya marcado Fijado con Desfijar y Ocultar, el comentario de sam con Fijar y Ocultar, y el comentario de ines marcado Oculto: solo tú e ines lo ven, con Mostrar.',
        caption: 'Un comentario fijado arriba, y uno oculto que solo ves tú y quien lo escribió.',
      },
    },
    {
      heading: 'Ocultar o fijar un comentario',
      paragraphs: [
        '**Ocultar** deja un comentario visible solo para ti y para quien lo escribió, marcado como oculto para ambos; **Mostrar** lo trae de vuelta.',
        '**Fijar** mantiene un comentario encima de los demás; **Desfijar** lo devuelve a su sitio. Fijar un comentario sustituye al que estaba fijado antes.',
      ],
    },
    {
      heading: 'Una opción predeterminada para cada entrada',
      paragraphs: [
        '**Perfil** › **Entradas públicas** › **Quién puede comentar** fija la opción para todas tus entradas públicas. Una entrada la sigue hasta que elijas otra cosa en esa entrada.',
      ],
    },
  ],
  limits: [
    'Un comentario oculto tiene que volver a mostrarse antes de poder fijarlo.',
    'Los comentarios ocultos no cuentan en ningún total, clasificación ni insignia para nadie más.',
  ],
};

export default article;
