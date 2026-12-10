import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'on-this-day',
  category: 'highlights-and-memories',
  title: 'Un día como hoy, en Momentos destacados y por correo',
  summary: 'Ve lo que escribiste este mismo día en años anteriores, y recíbelo por correo si quieres.',
  route: '/journal',
  related: ['highlights', 'read-like-a-book', 'year-in-review', 'email-choices', 'unsubscribe'],
  sections: [
    {
      heading: 'En Momentos destacados',
      paragraphs: [
        'Pulsa **Momentos destacados** en el diario. En **Un día como hoy**, las entradas con el mismo mes y día de hoy en años anteriores se agrupan según cuánto hace que las escribiste.',
        'También cuentan las entradas de los diarios compartidos contigo, y cada una muestra quién la escribió. El correo solo incluye las tuyas.',
        'Con el Seguimiento vital activado, sigue **Un día como hoy en tu seguimiento vital**: los elementos de tus registros que ocurrían este día en años anteriores, un viaje por cualquiera de sus días, y lo que registraste ese día en tus valoraciones, números, duraciones, sí o no y opciones diarias, como un ánimo de 4, cada uno abriendo su ámbito.',
      ],
      screenshot: {
        id: 'on-this-day',
        alt: 'La parte Un día como hoy de Momentos destacados: una entrada de hace un año sobre trasplantar un limonero, y la primera página del diario, de hace dos años.',
        caption: 'Un día como hoy, hace uno y dos años.',
      },
    },
    {
      heading: 'Por correo',
      steps: [
        'Abre **Perfil** y busca **Un día como hoy por correo**.',
        'Activa **Enviarme «Un día como hoy» por correo**.',
        'Elige la hora y el diario, o todos. Cada cambio se guarda al momento. La hora es la de tu zona horaria, configurada en **Perfil** › **Hora y calendario**.',
      ],
      paragraphs: [
        'Los días con entradas pasadas llega un correo a esa hora, con el título de cada entrada, sus primeras líneas y un enlace para abrirla. Los días sin entradas pasadas no se envía nada.',
        'Con el Seguimiento vital activado, el correo también incluye lo que tenían tus registros este día en años anteriores, y llega un día que los tenga aunque no haya entradas pasadas.',
      ],
    },
  ],
  tips: [
    'La misma parte de **Perfil** ofrece un **Resumen mensual por correo**, con un recuerdo del mismo mes de un año anterior, y un **Resumen del año por correo** el 1 de enero.',
    'Cada correo tiene un enlace que lo desactiva con un clic, sin iniciar sesión.',
  ],
  limits: [
    'Los correos están desactivados hasta que los activas, y necesitan una dirección de correo verificada.',
    'El correo solo te llega a ti y puede incluir entradas privadas, nunca más que su título y sus primeros 200 caracteres.',
    'Las entradas de la papelera y las cápsulas del tiempo selladas se dejan fuera.',
  ],
};

export default article;
