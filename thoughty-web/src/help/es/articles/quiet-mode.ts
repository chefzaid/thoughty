import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'quiet-mode',
  category: 'stats-and-moods',
  title: 'Tu racha de escritura, y el modo tranquilo',
  summary: 'La tarjeta que cuenta tus días seguidos, y cómo ocultar todas las cifras que miden cuánto escribes.',
  route: '/profile',
  related: ['stats-overview', 'writing-goals', 'records-and-habits', 'the-bell'],
  sections: [
    {
      heading: 'La tarjeta de racha de escritura',
      paragraphs: [
        'Encima del editor, una pequeña tarjeta cuenta los días seguidos en los que escribiste al menos una entrada, a partir de dos días. Si hoy aún no has escrito, la racha sigue.',
        'Después de tres días o más sin entradas, te ofrece en su lugar **Retoma donde lo dejaste**, con tu última entrada: **Escribir ahora** te lleva al editor, **Volver a leerla** abre esa entrada.',
      ],
      steps: [
        'Pulsa **Ocultar hasta mañana** (la ×) para guardarla por hoy.',
        'Para desactivarla, abre **Perfil** › **Apariencia**, desactiva **Tarjeta de racha de escritura** y pulsa **Guardar los cambios**.',
      ],
    },
    {
      heading: 'El modo tranquilo',
      paragraphs: [
        'Para los días en que las cifras se sienten como una presión, el modo tranquilo oculta los recuentos que miden cuánto escribes y conserva todo lo demás.',
      ],
      steps: [
        'Abre **Perfil** › **Apariencia**.',
        'Activa **Modo tranquilo**.',
        'Pulsa **Guardar los cambios**. Te sigue a todos tus dispositivos.',
      ],
    },
    {
      heading: 'Lo que oculta el modo tranquilo',
      paragraphs: [
        'Los días seguidos, los recuentos de palabras y los tiempos de lectura, el recuento de palabras y el objetivo del modo concentración, los logros, los objetivos de escritura, el resumen y el mapa de actividad de las estadísticas, el número de entradas por año y por mes, y los recuentos junto a tus etiquetas, tus emociones, tus récords y tus palabras.',
        'Tus entradas, el estado de ánimo medio y a lo largo del tiempo, las horas a las que escribes, tus horas más temprana y más tardía, y las lecturas de la IA se quedan.',
      ],
    },
  ],
  tips: [
    'Mientras el modo tranquilo está activado, el resumen mensual y el resumen del año por correo cuentan tu mes o tu año con palabras en lugar de cifras.',
  ],
  limits: [
    'El modo tranquilo cambia lo que ves, no lo que se guarda: desactívalo y vuelven todas las cifras.',
  ],
};

export default article;
