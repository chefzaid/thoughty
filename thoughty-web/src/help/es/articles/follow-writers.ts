import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'follow-writers',
  category: 'sharing-and-social',
  title: 'Seguir a escritores y temas',
  summary: 'Sigue a los escritores y las etiquetas que te gustan, mira quién te sigue y quita a un seguidor sin hacer ruido.',
  route: '/feed',
  related: ['followers-by-approval', 'the-feed', 'mute-and-block', 'messages'],
  sections: [
    {
      heading: 'Seguir a un escritor o un tema',
      steps: [
        'En el feed, pulsa **Seguir** junto al nombre de un escritor. Entonces pone **Siguiendo**; vuelve a pulsarlo para dejar de seguirlo.',
        'Para seguir un tema, pulsa una etiqueta bajo una entrada y luego **Seguir el tema**.',
        'Abre la pestaña **Siguiendo** para leer sus entradas.',
      ],
    },
    {
      heading: 'Tu pestaña Siguiendo',
      paragraphs: [
        'Encima de las entradas, **Personas a las que sigues** y **Temas que sigues** muestran lo que sigues, cada uno con una cruz para dejar de seguirlo. **Tus seguidores** muestra quién te sigue: solo lo ves tú.',
        'La cruz junto a un seguidor lo quita. No se le avisa, y puede volver a seguirte.',
      ],
      screenshot: {
        id: 'feed-following',
        alt: 'El panel de la pestaña Siguiendo: Personas a las que sigues (maya y sam), Temas que sigues (#paseos), Te piden seguirte (ines, con los botones de aprobar y rechazar) y Tus seguidores (maya y sam), con los recuentos Siguiendo: 2, Seguidores: 2 y Solicitudes: 1.',
        caption: 'A quién sigues, qué sigues y quién te sigue.',
      },
    },
  ],
  tips: [
    'Los escritores a los que sigues y que te siguen pueden escribirte en **Mensajes**.',
  ],
  limits: [
    'Un escritor que aprueba a sus seguidores recibe una solicitud en su lugar: consulta el artículo sobre aprobar seguidores.',
    'Seguir no está disponible mientras tu servidor ha pausado el uso compartido.',
  ],
};

export default article;
