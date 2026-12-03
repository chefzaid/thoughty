import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'feature-turned-off',
  category: 'troubleshooting',
  title: 'Una función dice que está desactivada por ahora',
  summary: 'Tu servidor puede pausar para todos la IA, el conversor de libros, la sincronización en la nube o el uso compartido, y conserva todo lo que creaste con ellos.',
  related: ['ai-not-available', 'sharing-paused', 'cloud-sync', 'make-a-book'],
  sections: [
    {
      heading: 'Lo que se puede desactivar',
      paragraphs: [
        'Quien gestiona tu servidor puede desactivar cuatro funciones para todos, sin una actualización. Donde buscarías una, una breve nota lo indica:',
      ],
      steps: [
        'La IA: «Las funciones de IA están desactivadas por ahora. Todo lo demás funciona como siempre, y tu configuración de IA se conserva.»',
        'El conversor de libros: «El conversor de libros está desactivado por ahora. Tus entradas y las versiones guardadas de tus libros se conservan.»',
        'La sincronización en la nube: «La sincronización en la nube está desactivada por ahora. Tus conexiones y programaciones se conservan, y la sincronización se reanuda cuando vuelva.»',
        'El uso compartido: «Compartir está desactivado por ahora: el feed y los enlaces privados están en pausa. Nada de lo que compartiste ha cambiado, y todo vuelve cuando se reactive.»',
      ],
    },
    {
      heading: 'Qué hacer',
      paragraphs: [
        'Nada por tu parte: tus ajustes, tus claves, tus libros guardados, tus conexiones a la nube, tus enlaces privados y tus entradas públicas se conservan tal como estaban, y vuelven cuando la función se reactiva. Una petición que llega al servidor mientras tanto dice «Esta función está desactivada por ahora. Vuelve a intentarlo más tarde.»',
      ],
    },
  ],
  limits: [
    'Solo quien gestiona tu servidor puede volver a activar una función.',
    'Una sincronización en la nube programada espera, y se ejecuta cuando vuelve la sincronización en la nube.',
  ],
};

export default article;
