import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'leaderboard',
  category: 'sharing-and-social',
  title: 'La clasificación y tus logros',
  summary: 'Mira los escritores más activos y las entradas con más me gusta y más comentadas, y tu propio karma y tus insignias.',
  route: '/feed',
  related: ['the-feed', 'likes-and-comments', 'stats-overview'],
  sections: [
    {
      heading: 'La clasificación',
      steps: [
        'En **Social** › **Feed**, pulsa **Clasificación**.',
        'Elige **Esta semana**, **Este mes**, **Este año** o **Desde siempre**.',
      ],
      paragraphs: [
        'Muestra los **Escritores más activos**, las **Entradas con más me gusta** y las **Entradas más comentadas**.',
      ],
      screenshot: {
        id: 'leaderboard',
        alt: 'La página Clasificación para Este mes: Escritores más activos, maya primera con 2 entradas públicas, y luego sam, robin y lena con 1 cada uno.',
        caption: 'Solo cuentan las entradas públicas.',
      },
    },
    {
      heading: 'Tus logros',
      paragraphs: [
        '**Perfil** › **Logros** muestra tu **Karma**, es decir, los me gusta y los comentarios que otros dieron a tus entradas públicas y a tus comentarios, más tus seguidores, y diez insignias, como las rachas de escritura y los me gusta recibidos. Solo tú ves esta sección.',
      ],
    },
  ],
  limits: [
    'Solo cuentan las entradas públicas que se muestran en el feed. Las entradas compartidas con personas seleccionadas, y los me gusta y comentarios de los escritores en sus propias entradas, nunca cuentan.',
    'El modo tranquilo oculta **Logros**.',
  ],
};

export default article;
