import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'report-an-entry',
  category: 'moderation',
  title: 'Reportar una entrada',
  summary: 'Avisa a un administrador de una entrada del feed que no debería estar ahí. El escritor nunca sabe quién la reportó.',
  route: '/feed',
  related: ['moderation-decisions', 'mute-and-block', 'comment-controls', 'the-feed'],
  sections: [
    {
      heading: 'Reportarla',
      steps: [
        'En el feed, pulsa el botón ⋯ junto al nombre del escritor y elige **Reportar esta entrada**.',
        'Elige el motivo: **Violencia o amenazas**, **Odio**, **Acoso**, **Autolesiones**, **Contenido sexual**, **Spam** u **Otra cosa**.',
        'Si quieres, añade una nota para el administrador, de hasta 500 caracteres. Solo la lee el administrador.',
        'Pulsa **Enviar el reporte**.',
      ],
      screenshot: {
        id: 'report-dialog',
        alt: 'La ventana Reportar esta entrada de sam: ¿Por qué la reportas? con Spam elegido entre los siete motivos, una nota para el administrador y los botones Cancelar y Enviar el reporte.',
        caption: 'Al escritor nunca se le dice quién reportó su entrada.',
      },
    },
    {
      heading: 'Lo que pasa después',
      paragraphs: [
        'Primero, una revisión previa con IA lee el título y el texto de la entrada y asigna una gravedad al reporte, para que los más graves se revisen primero. Nunca ve quién reportó, tu nota ni el nombre del escritor.',
        'Después, un administrador lee la entrada con los reportes y decide: dejarla, o actuar sobre ella, por ejemplo pidiendo al escritor que la haga privada u ocultándola del feed. Sigues siendo anónimo en todo momento.',
      ],
    },
  ],
  tips: [
    'Para dejar de ver a un escritor en el acto, siléncialo o bloquéalo desde el mismo menú.',
    'Para reportar el chat con la IA que un escritor compartió bajo una entrada, ábrelo con **Chat con la IA compartido** y pulsa **Reportar este chat con la IA**: los mismos motivos, una vez por chat, además de cualquier reporte de la entrada.',
  ],
  limits: [
    'Puedes reportar una entrada que puedes leer en el feed, una vez, y nunca una tuya ni el avance de un escritor que aprueba a sus seguidores.',
    'Puedes enviar hasta 10 reportes por hora.',
    'La revisión previa con IA se omite cuando no hay IA configurada, la IA está desactivada en tu servidor o el diario de la entrada mantiene sus entradas lejos de la IA. El reporte llega igualmente a un administrador.',
    'No se puede reportar nada mientras tu servidor ha pausado el uso compartido.',
  ],
};

export default article;
