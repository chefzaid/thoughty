import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'saved-entries',
  category: 'sharing-and-social',
  title: 'Guardar entradas para volver a leerlas',
  summary: 'Guarda las entradas de otros escritores en una lista privada, Guardadas. Al escritor no se le avisa.',
  route: '/feed',
  related: ['the-feed', 'likes-and-comments', 'mute-and-block'],
  sections: [
    {
      heading: 'Guardar una entrada',
      steps: [
        'Bajo la entrada de otro escritor en el feed, pulsa **Guardar** (el marcador).',
        'Vuelve a encontrarla en la pestaña **Guardadas** del feed, la guardada más recientemente primero.',
        'Vuelve a pulsar el marcador para sacarla de la lista.',
      ],
      paragraphs: [
        'Solo tú ves tu lista de guardadas. Al escritor no se le avisa, y guardar no cuenta en ningún me gusta, karma, insignia ni clasificación.',
      ],
    },
  ],
  limits: [
    'Una entrada sale para siempre de todas las listas de guardadas cuando deja de estar compartida: si se hace privada o se bloquea, se archiva, se modera o se elimina.',
    'Bloquear a un escritor, o que te bloquee, saca sus entradas de tu lista para siempre.',
    'Tus propias entradas no se pueden guardar.',
  ],
};

export default article;
