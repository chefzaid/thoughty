import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'offline',
  category: 'troubleshooting',
  title: 'Thoughty dice que estás sin conexión, o que no se puede conectar',
  summary: 'Sigue escribiendo sin conexión, y lo que pasa con tu borrador y tu sesión cuando Thoughty vuelve a responder.',
  route: '/journal',
  related: ['composer', 'install-thoughty', 'cant-sign-in', 'live-updates'],
  sections: [
    {
      heading: '«Estás sin conexión»',
      paragraphs: [
        'Este aviso aparece bajo el menú cuando tu dispositivo pierde la conexión, o cuando no se pudo conectar con Thoughty al abrirlo (sin conexión, o con el servidor caído). Puedes seguir escribiendo: el editor guarda tu borrador en este dispositivo y dice «Sin conexión: guardado en este dispositivo».',
        'Tus entradas, tus diarios y lo demás esperan a la conexión, y **Guardar** la necesita.',
      ],
      screenshot: {
        id: 'offline-notice',
        alt: 'El aviso Estás sin conexión, Puedes seguir escribiendo: tu borrador se queda en este dispositivo y se guarda en cuanto se pueda volver a conectar con Thoughty, encima del editor con un borrador y la línea Sin conexión: guardado en este dispositivo.',
        caption: 'Sin conexión, el borrador se guarda en este dispositivo.',
      },
    },
    {
      heading: 'Cuando vuelve la conexión',
      paragraphs: [
        'En cuanto Thoughty responde, se comprueba tu sesión, se envía el borrador y todo se vuelve a leer, por sí solo. Si otro dispositivo cambió el borrador mientras tanto, el editor pregunta qué versión conservar.',
        'Si tu sesión terminó mientras tanto (cerraste sesión en otro sitio, o caducó), vuelve la página de inicio de sesión, y el borrador se queda en el dispositivo para cuando inicies sesión.',
      ],
    },
    {
      heading: '«No se puede conectar con Thoughty en este momento»',
      paragraphs: [
        'Esta página aparece cuando sigues con la sesión iniciada pero Thoughty no respondió y este dispositivo no ha abierto antes tu diario. Tu diario se abre en cuanto Thoughty responde: vuelve a intentarlo por sí solo, y **Volver a intentarlo** lo intenta en el acto. **Cerrar sesión** cierra tu sesión.',
      ],
    },
  ],
  tips: [
    'Cerrar sesión sin conexión la cierra en el acto, y el servidor recibe el aviso en la siguiente carga.',
  ],
  limits: [
    'Thoughty solo se abre sin conexión en un navegador donde se abrió antes en línea, con tu sesión iniciada.',
    'Las fotos y los archivos compartidos hacia Thoughty sin conexión no se guardan en el dispositivo: deja la pestaña abierta hasta que puedas guardar.',
  ],
};

export default article;
