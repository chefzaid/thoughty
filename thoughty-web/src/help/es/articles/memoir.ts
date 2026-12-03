import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'memoir',
  category: 'books-and-memoir',
  title: 'Escribir tus memorias, una pregunta por semana',
  summary: 'Responde cada semana a una pregunta sobre tu vida, capítulo a capítulo, y convierte las respuestas en un libro.',
  route: '/memoir',
  related: ['memoir-answers', 'simple-memoir', 'book-sources', 'life-eras'],
  sections: [
    {
      heading: 'Empezar tus memorias',
      steps: [
        'Abre **Escritura** › **Memorias**.',
        'En **¿Adónde van tus respuestas?**, elige **Un nuevo diario privado** y dale un **Nombre del diario**, o elige uno de tus diarios.',
        'Elige el día de la semana en **Nueva pregunta cada**, y si quieres **Enviarme por correo la pregunta de cada semana**.',
        'En **Temas que añadir**, marca los temas que forman parte de tu vida, como la maternidad o la paternidad, o la migración. Ninguno está activado por defecto.',
        'Pulsa **Empezar mis memorias**.',
      ],
    },
    {
      heading: 'La pregunta de esta semana',
      paragraphs: [
        'Cada semana llega una pregunta nueva a las 9:00 de tu zona horaria, el día que elegiste. Te espera en la página Memorias, y por correo si lo pediste.',
      ],
      steps: [
        '**Responder** abre el formulario de respuesta bajo la pregunta.',
        '**Esta semana no** aparta la pregunta: vuelve dentro de cuatro semanas, y se ofrece enseguida la siguiente.',
        '**Saltar esta pregunta** pasa a otra: no vuelve hasta después de todas las demás.',
      ],
      screenshot: {
        id: 'memoir-week',
        alt: 'La pregunta de esta semana, en el capítulo Infancia: cómo era la casa donde creciste, con el día de la próxima pregunta y los botones Responder, Esta semana no y Saltar esta pregunta.',
        caption: 'La pregunta de esta semana, y lo que puedes hacer con ella.',
      },
    },
    {
      heading: 'Cualquier pregunta, en cualquier momento',
      paragraphs: [
        '**Todas las preguntas** muestra todas las preguntas por capítulo de tu vida: la infancia, la juventud, la familia, el amor y la amistad, el trabajo, los lugares y las lecciones, además de los temas que añadiste. Responde cualquiera, en el orden que quieras.',
        '**Tu progreso** cuenta las preguntas respondidas, las palabras, una estimación de las páginas del libro y los capítulos empezados. **Convertir mis memorias en un libro** abre el conversor de libros en tus memorias.',
      ],
    },
  ],
  tips: [
    'Las respuestas son entradas privadas en tu diario de memorias, etiquetadas por capítulo, así que aparecen en tu diario como cualquier entrada.',
    'En **Ajustes de las memorias**, cambia el día, el correo o los temas, **Pausar las preguntas semanales** o **Dejar las memorias**. Dejarlas conserva todas las respuestas.',
  ],
  limits: [
    'El correo semanal solo se envía a una dirección verificada.',
    'Quitar un tema retira sus preguntas de la lista; las respuestas que escribiste se quedan en tu diario de memorias.',
  ],
};

export default article;
