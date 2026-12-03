import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'export-entries',
  category: 'import-and-export',
  title: 'Exportar tus entradas',
  summary: 'Descarga un diario o todo tu diario como texto, JSON, Markdown, CSV, un documento o una carpeta con tus archivos.',
  route: '/import-export?section=export',
  related: ['import-files', 'download-your-data', 'cloud-sync', 'make-a-book', 'shared-diaries'],
  sections: [
    {
      heading: 'Descargar una exportación',
      steps: [
        'En el diario, elige el diario en las pestañas, o **Todos los diarios** para todo.',
        'Abre **Datos** › **Importar/Exportar**. La sección **Exportar** indica el diario que exportará.',
        'Elige el **Formato**.',
        'Marca **Incluir la visibilidad** para conservar si cada entrada es pública o privada y, en JSON, **Incluir los lugares** para conservar los lugares de tus entradas.',
        'Pulsa **Descargar**.',
      ],
      screenshot: {
        id: 'export-section',
        alt: 'La sección Exportar para el diario Personal, con el Formato en JSON, las casillas Incluir la visibilidad e Incluir los lugares, y el botón Descargar.',
        caption: 'Una exportación de un diario, en JSON.',
      },
    },
    {
      heading: 'Qué formato elegir',
      paragraphs: [
        'Texto, JSON, Markdown y CSV guardan tus entradas como texto, para conservarlas o importarlas en otro sitio; Thoughty vuelve a importar cada uno de ellos. Una imagen colocada en una entrada sigue siendo una referencia al archivo, no la imagen en sí. CSV es el que más conserva: con sus columnas de favoritas y archivadas, devuelve cada entrada tal como era, salvo sus archivos y su lugar.',
        'PDF, EPUB y HTML crean un documento para leer, agrupado por mes, con las imágenes que tus entradas colocan en su texto.',
        '**Carpeta Markdown con adjuntos (.zip)** crea un archivo Markdown por entrada, en una carpeta por diario y año, con tus archivos al lado. Se abre tal cual en editores como Obsidian, y Thoughty la vuelve a importar entera, archivos incluidos.',
      ],
    },
  ],
  tips: [
    'La exportación de un diario compartido que te pertenece reúne todas las entradas de los miembros que puedes leer, cada una con quien la escribió; la exportación que hace un coautor, y la sincronización en la nube, reúnen sus propias entradas.',
    'Cada archivo lleva el nombre del diario y la fecha de tu propio día.',
    'La disposición del texto de una exportación en Texto sigue la **Configuración del formato**, más abajo en la página, que también usan las importaciones.',
  ],
  limits: [
    'Solo JSON incluye los lugares, y solo cuando marcas **Incluir los lugares**.',
    'Una carpeta Markdown incluye los videos hasta que suman 2 GB. Su README enumera los que quedaron fuera, para descargarlos desde la aplicación.',
    'Los documentos (PDF, EPUB, HTML) incluyen imágenes de hasta 5 MB cada una y 25 MB en total, muestran un video con un fotograma fijo y dejan fuera los demás archivos.',
  ],
};

export default article;
