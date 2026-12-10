import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'tags',
  category: 'diaries-and-tags',
  title: 'Organizar con etiquetas',
  summary: 'Etiqueta las entradas mientras escribes y luego cambia el nombre, el color, el grupo o elimina etiquetas en un solo lugar.',
  route: '/tags',
  related: ['diaries', 'first-entry', 'composer', 'filters', 'auto-tag', 'find-duplicates'],
  sections: [
    {
      heading: 'Etiquetar una entrada',
      steps: [
        'En el editor o en el editor de entradas, haz clic en **etiquetas...**.',
        'Escribe una etiqueta. Se te sugieren las etiquetas que ya usas: elige una con las flechas y `Intro`, o pulsa `Intro` para añadir una nueva.',
        'Añade todas las que necesites. Pulsa la × de una etiqueta para quitarla.',
      ],
    },
    {
      heading: 'Gestionar tus etiquetas',
      steps: [
        'Abre **Datos** › **Etiquetas**. Cada etiqueta muestra cuántas entradas la llevan.',
        'Cambia su **Nombre** para renombrarla en todas las entradas, y dale una **Categoría** (como Trabajo o Salud) y un **Color**.',
        'Pulsa **Guardar los cambios**.',
      ],
      paragraphs: [
        '**Restablecer** devuelve el color y la categoría de una etiqueta a como estaban. **Eliminar la etiqueta** quita la etiqueta de todas sus entradas, después de que confirmes. Las entradas se conservan.',
        'Para preparar una etiqueta antes de usarla, escríbela en **Etiqueta nueva** y pulsa **Añadir la etiqueta**.',
        'Con un diario compartido, cada etiqueta cuenta también las entradas de tus coautores. Cambiar el nombre de una etiqueta o eliminarla solo cambia tus propias entradas; una etiqueta que solo usan tus coautores es suya para renombrarla o eliminarla.',
        'Con el Seguimiento vital activado, los elementos de tus registros llevan las mismas etiquetas: cada etiqueta los cuenta también, y cambiarle el nombre o eliminarla los cambia junto con tus entradas.',
      ],
      screenshot: {
        id: 'tags-page',
        alt: 'La página Etiquetas con el campo Etiqueta nueva y, en Organización de etiquetas, cada etiqueta con su número de entradas y sus campos Nombre, Categoría y Color.',
        caption: 'La página Etiquetas. Los cambios se aplican a todas tus entradas.',
      },
    },
  ],
  tips: [
    'En el diario, **Filtrar por etiquetas...** muestra solo las entradas con las etiquetas que elijas.',
    '**Organizar las etiquetas del diario** le pide a la IA que sugiera un conjunto de etiquetas más reducido para todo tu diario. Revisas cada cambio antes de que se guarde nada.',
  ],
  limits: [
    'Una entrada necesita al menos una etiqueta, salvo que el etiquetado automático esté activado.',
    '**Organizar las etiquetas del diario** usa IA, así que solo funciona mientras la IA está activada.',
  ],
};

export default article;
