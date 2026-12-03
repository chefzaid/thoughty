import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'live-updates',
  category: 'troubleshooting',
  title: 'Los mensajes y las notificaciones nuevos tardan en aparecer',
  summary: 'Cómo muestra Thoughty los mensajes, las notificaciones y los comentarios nuevos a medida que llegan, y qué hace cuando la conexión en directo falla.',
  route: '/messages',
  related: ['the-bell', 'messages-notifications', 'the-feed', 'offline'],
  sections: [
    {
      heading: 'Lo que llega en directo',
      paragraphs: [
        'Mientras Thoughty está abierto, una conexión en directo trae en el acto los mensajes nuevos, las notificaciones de la campana, los comentarios y los me gusta de una entrada cuyos comentarios tienes abiertos, y el aviso de entradas nuevas en el feed.',
      ],
    },
    {
      heading: 'Cuando la conexión en directo falla',
      paragraphs: [
        'Thoughty sigue comprobando por sí solo, solo que con menos frecuencia: una conversación abierta cada 20 segundos, la campana cada minuto mientras la página está en primer plano, y el feed de vez en cuando. La conexión vuelve sola, y lo reintenta tras una espera que crece hasta un minuto.',
      ],
      steps: [
        'Espera un minuto, o recarga la página.',
        'Comprueba tu conexión. Algunas redes de empresa y VPN bloquean las conexiones en directo: allí, las comprobaciones de arriba siguen funcionando.',
        'Si se cerró tu sesión en otro dispositivo o cambiaste tu contraseña, vuelve a iniciar sesión.',
      ],
    },
  ],
  limits: [
    'La conexión en directo, la campana y los mensajes solo están disponibles mientras tu servidor permite el uso compartido.',
    'Nada llega como notificación al teléfono ni como correo: las notificaciones solo están en la aplicación.',
  ],
};

export default article;
