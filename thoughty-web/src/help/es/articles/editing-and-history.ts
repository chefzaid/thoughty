import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'editing-and-history',
  category: 'writing',
  title: 'Editar una entrada y ver su historial',
  summary: 'Cambia una entrada cuando quieras. Cada versión anterior se conserva, y puedes leerla o eliminarla.',
  route: '/journal',
  related: ['recycle-bin', 'move-to-diary', 'composer', 'rephrase', 'shared-diaries', 'entry-actions', 'link-entries'],
  sections: [
    {
      heading: 'Editar una entrada',
      steps: [
        'En el diario, busca la entrada y pulsa **Editar** (el lápiz de arriba a la derecha de su tarjeta).',
        'Cambia el texto, el título, las etiquetas, el estado de ánimo o cualquier otra cosa.',
        'Pulsa **Guardar**, o **Cancelar** para dejarla como estaba.',
      ],
    },
    {
      heading: 'Ver las versiones anteriores',
      steps: [
        'En la entrada, pulsa **Más acciones** (los tres puntos).',
        'Elige **Ver el historial**.',
        'Aparece cada versión anterior, de la más reciente a la más antigua, con su fecha y su texto. Pulsa la papelera junto a una para eliminar esa versión.',
      ],
      paragraphs: [
        'Una entrada que nunca cambiaste dice **No hay versiones anteriores**.',
      ],
      screenshot: {
        id: 'entry-history',
        alt: 'Una tarjeta de entrada con su historial abierto debajo, que muestra una versión anterior del texto con su fecha.',
        caption: 'El historial de una entrada editada una vez.',
      },
    },
  ],
  tips: [
    'Cada vez que guardas un cambio, la versión anterior pasa al historial.',
    'Marcar una tarea desde el diario también es un cambio, y queda en el historial.',
    'En un diario compartido, cualquier miembro puede editar una entrada, y cada versión anterior dice quién la cambió.',
  ],
  limits: [
    'Una cápsula del tiempo sellada no se puede editar hasta que se abre, y no tiene historial.',
  ],
};

export default article;
