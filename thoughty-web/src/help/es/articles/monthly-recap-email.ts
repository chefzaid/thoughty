import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'monthly-recap-email',
  category: 'notifications-and-emails',
  title: 'Recibir un resumen mensual por correo',
  summary: 'El día 1 de cada mes, un correo sobre el mes que acaba de terminar, con un recuerdo de un año anterior.',
  route: '/profile',
  related: ['email-choices', 'year-in-review', 'on-this-day', 'unsubscribe'],
  sections: [
    {
      heading: 'Activarlo',
      steps: [
        'Abre **Perfil** y busca **Resumen mensual por correo**.',
        'Activa **Enviarme un resumen mensual por correo**.',
        'Elige la **Hora de envío** y el **Diario**, o **Todos los diarios**. La hora es la de tu zona horaria, configurada en **Perfil** › **Hora y calendario**.',
      ],
    },
    {
      heading: 'Lo que contiene',
      paragraphs: [
        'Cuántas entradas, palabras y días de escritura tuvo el mes, tus tres etiquetas más usadas, la media de los estados de ánimo que anotaste, un recuerdo del mismo mes de un año anterior (su título y como mucho sus primeros 200 caracteres, con un enlace) y un enlace a tu resumen del año.',
        'Con el Seguimiento vital activado, sigue una parte sobre tus registros: los elementos del mes de cada registro, sus tres primeros títulos y cuántos más.',
      ],
    },
  ],
  tips: [
    'En modo tranquilo, el resumen cuenta tu mes con palabras en lugar de cifras.',
    'El **Resumen del año por correo**, justo debajo en tu perfil, hace lo mismo con el año entero el 1 de enero.',
  ],
  limits: [
    'Un mes sin entradas, sin recuerdo y sin elementos de registro no envía nada.',
    'El recuerdo puede ser una entrada privada, ya que el correo solo va a tu dirección verificada. Las entradas de la papelera se dejan fuera, y ninguna IA lee tus entradas.',
  ],
};

export default article;
