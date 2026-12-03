import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'read-only-maintenance',
  category: 'troubleshooting',
  title: 'Thoughty está en solo lectura en este momento',
  summary: 'Durante el mantenimiento puedes iniciar sesión y leerlo todo, pero durante un rato no se puede guardar nada. Lo que estás escribiendo se queda donde está.',
  related: ['offline', 'error-messages', 'feature-turned-off', 'composer'],
  sections: [
    {
      heading: 'Lo que ves',
      paragraphs: [
        'Mientras quien gestiona tu servidor trabaja en él, por ejemplo para actualizar su base de datos, Thoughty pasa a solo lectura durante un rato. Un aviso arriba de la aplicación dice «Thoughty está en solo lectura por mantenimiento.», a veces con unas palabras del equipo, como cuándo debería terminar.',
        'Un guardado que se intenta mientras tanto dice «Thoughty está en solo lectura por mantenimiento en este momento, así que no se guardó nada. Lo que escribiste sigue aquí: vuelve a intentarlo cuando termine.»',
      ],
    },
    {
      heading: 'Lo que sigue funcionando',
      paragraphs: [
        'Puedes iniciar y cerrar sesión, leer tu diario, buscar en él, desbloquear tus diarios bloqueados con tu PIN y descargar tus libros y tus exportaciones. Las páginas abiertas se siguen actualizando como siempre.',
      ],
    },
    {
      heading: 'Qué hacer',
      steps: [
        'Deja lo que estabas escribiendo donde está: el editor conserva tu texto, tu título y tus etiquetas después de un guardado rechazado.',
        'Cuando desaparezca el aviso, vuelve a pulsar **Guardar**.',
      ],
      paragraphs: [
        'Los correos y los recordatorios que tocan durante el mantenimiento se envían cuando termina.',
      ],
    },
    {
      heading: 'Anuncios',
      paragraphs: [
        'El equipo también puede publicar un breve anuncio arriba de la aplicación, por ejemplo para decir cuándo está previsto un mantenimiento. Se muestra en tu idioma, o en inglés si no se escribió en el tuyo, o si no en otro idioma en el que se escribió. Pulsa **Descartar este anuncio** para ocultarlo: se queda oculto en todos tus dispositivos hasta que se publica un anuncio nuevo.',
      ],
    },
  ],
  limits: [
    'Solo quien gestiona tu servidor puede terminar el mantenimiento.',
    'No se puede crear una cuenta nueva mientras Thoughty está en solo lectura.',
  ],
};

export default article;
