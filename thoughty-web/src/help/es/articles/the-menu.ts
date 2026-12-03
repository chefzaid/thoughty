import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'the-menu',
  category: 'getting-started',
  title: 'Oriéntate en el menú',
  summary: 'La barra de arriba de cada página: cuatro grupos de páginas y tus herramientas a la derecha.',
  route: '/journal',
  related: ['first-entry', 'diaries', 'recycle-bin', 'stats-overview', 'privacy-blur', 'the-bell', 'quick-capture', 'open-tasks', 'your-profile'],
  sections: [
    {
      heading: 'Los cuatro grupos',
      paragraphs: [
        'Cada grupo es un botón. Púlsalo para abrir una lista corta de páginas y elige una. El grupo de la página en la que estás aparece resaltado.',
        'Los administradores de tu servidor tienen un quinto grupo, **Administración**, con las páginas de moderación, de IA y de ajustes de la aplicación.',
      ],
      steps: [
        '**Escritura**: **Diario**, **Memorias** y **Tareas** (las tareas pendientes de tus entradas).',
        '**Social**: **Feed**, **Mensajes** y **Personas**.',
        '**Análisis**: **Estadísticas** y **Resumen del año**.',
        '**Datos**: **Gestionar diarios**, **Etiquetas**, **Importar/Exportar** y la **Papelera**.',
      ],
      screenshot: {
        id: 'menu-data-group',
        alt: 'El menú de arriba con el grupo Datos abierto, que muestra Gestionar diarios, Etiquetas, Importar/Exportar y Papelera.',
        caption: 'El grupo Datos abierto. El mismo panel se abre debajo de cada grupo.',
      },
    },
    {
      heading: 'Los botones de la derecha',
      paragraphs: [
        'De izquierda a derecha: **Notificaciones** (la campana), **Captura rápida** (el rayo, para una nota privada rápida), **Desenfocar el texto de las entradas** (el ojo, para cuando pasa alguien), el centro de ayuda (el signo de interrogación), tu **Perfil** con tu foto y tu nombre, y **Cerrar sesión**.',
        'El logotipo de **Thoughty** siempre te devuelve a tu diario.',
      ],
    },
    {
      heading: 'Con el teclado',
      paragraphs: [
        'Pulsa `Tab` para llegar a un grupo y `Intro` para abrirlo. `Esc` cierra el panel y te devuelve a su botón.',
        'Algunos atajos funcionan desde cualquier página: `Ctrl+Shift+Espacio` abre la captura rápida y `Ctrl+Shift+E` desenfoca o muestra el texto de las entradas (`Cmd` en lugar de `Ctrl` en un Mac).',
      ],
    },
  ],
  tips: [
    'En una pantalla estrecha, los grupos pasan a una segunda fila, de dos en dos en un teléfono, y un panel se abre a lo ancho de todo el menú.',
  ],
  limits: [
    '**Feed** y **Mensajes** no se muestran mientras el uso compartido público esté desactivado en tu servidor.',
  ],
};

export default article;
