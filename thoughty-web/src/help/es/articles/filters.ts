import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'filters',
  category: 'search-and-filters',
  title: 'Acotar el diario con los filtros',
  summary: 'Muestra solo las entradas con unas etiquetas, de una fecha, con un estado de ánimo, de una etapa de tu vida o sobre alguien.',
  route: '/journal',
  related: ['search-entries', 'saved-searches', 'life-eras', 'tags'],
  sections: [
    {
      heading: 'Los filtros',
      paragraphs: [
        'Los filtros están debajo de la barra de búsqueda en **Escritura** › **Diario**. Todos se combinan entre sí, con la búsqueda y con el diario en el que estás.',
      ],
      steps: [
        '**Filtrar por etiquetas...**: elige una o varias de tus etiquetas.',
        '**Filtrar por fecha**: elige un día. El selector de fecha solo ofrece días que tienen entradas.',
        'El botón de visibilidad pasa por **Todas**, **Público**, **Privado** y **Personas seleccionadas**.',
        'El botón de archivo pasa por **Activas** (lo predeterminado, con las entradas archivadas ocultas), **Archivadas** y **Todas**.',
        '**Favoritas**: solo las entradas que marcaste con la estrella.',
        '**Filtrar por estado de ánimo**: **Con estado de ánimo**, **Sin estado de ánimo**, **Bueno o muy bueno**, **Bajo o muy bajo**, o un estado de ánimo concreto.',
        '**Etapa de la vida**: las entradas de una etapa de tu vida. Aparece cuando has nombrado etapas en **Perfil**.',
        '**Persona**: las entradas que mencionan a alguien. Aparece cuando tus entradas mencionan personas con `@`.',
      ],
      screenshot: {
        id: 'journal-filters',
        alt: 'La barra de filtros con la etiqueta paseos, el estado de ánimo Bueno o muy bueno y la etapa de la vida Los años del huerto seleccionados, junto a Favoritas, Activas, el menú Persona y Restablecer los filtros.',
        caption: 'Tres filtros a la vez: una etiqueta, un estado de ánimo y una etapa de la vida.',
      },
    },
    {
      heading: 'Quitarlos',
      paragraphs: [
        '**Restablecer los filtros** quita la búsqueda y todos los filtros a la vez, y vuelve a mostrar tus entradas activas.',
      ],
    },
  ],
  tips: [
    'El engranaje junto a **Etapa de la vida** abre tus etapas en **Perfil**, y el botón junto a **Persona** abre **Personas**.',
    'Para volver a menudo a una combinación, guárdala con **Búsquedas guardadas**.',
    '**Entrada al azar** y **Leer** eligen entre las entradas que muestran los filtros.',
  ],
  limits: [
    'Los filtros muestran entradas del diario en el que estás. Elige **Todos los diarios** para filtrar en todos.',
  ],
};

export default article;
