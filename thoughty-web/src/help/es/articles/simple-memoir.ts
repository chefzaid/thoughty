import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'simple-memoir',
  category: 'books-and-memoir',
  title: 'El modo sencillo, para quien solo quiere responder',
  summary: 'Una pregunta grande y un botón grande, para un abuelo, una abuela o cualquiera que solo quiera contar su historia.',
  route: '/memoir/simple',
  related: ['memoir', 'memoir-answers'],
  sections: [
    {
      heading: 'Abrir el modo sencillo',
      steps: [
        'En la página Memorias, busca la tarjeta **Modo sencillo** y pulsa **Abrir el modo sencillo**.',
        'Para llegar ahí cada vez, marca **Abrir en modo sencillo al iniciar sesión y desde el correo semanal**.',
      ],
      paragraphs: [
        'El modo sencillo muestra solo la pregunta, en letra grande, y un botón. No hay menú, ni pie de página, ni nada más que buscar.',
      ],
    },
    {
      heading: 'Responder',
      steps: [
        'Pulsa **Grabar mi respuesta** y habla. Pulsa **Detener la grabación** al terminar.',
        'Pulsa **Escuchar tu respuesta** para oírla, **Volver a grabar** para empezar de nuevo, o **Guardar mi respuesta**.',
        'Un agradecimiento confirma que la respuesta está guardada y cuándo llega la próxima pregunta.',
      ],
      screenshot: {
        id: 'simple-memoir',
        alt: 'El modo sencillo: Tus memorias, Infancia, la pregunta sobre la casa donde creciste, en letra muy grande, un botón grande Grabar mi respuesta y el enlace Abrir la aplicación completa.',
        caption: 'El modo sencillo: la pregunta y un solo botón.',
      },
    },
  ],
  tips: [
    'Cuando el navegador no puede grabar o se rechaza el micrófono, un campo de texto grande ocupa el lugar del botón.',
    'Después de responder a una pregunta anterior, **Responder la pregunta de esta semana** ofrece la de la semana.',
  ],
  limits: [
    'Una respuesta grabada se guarda como grabación, sin texto. En el diario, **Transcribir el audio** en ella puede convertirla en texto.',
    'Dejar las memorias desactiva el modo sencillo.',
  ],
};

export default article;
