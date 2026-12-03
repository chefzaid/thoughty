import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'attachments',
  category: 'writing',
  title: 'Añadir fotos y archivos',
  summary: 'Adjunta imágenes, grabaciones, videos, PDF y archivos de texto a una entrada.',
  route: '/journal',
  related: ['composer', 'markdown', 'editing-and-history', 'own-model'],
  sections: [
    {
      heading: 'Adjuntar un archivo',
      steps: [
        'En el editor, pulsa **Adjuntar archivos** (el clip).',
        'Elige uno o varios archivos. Cada uno aparece como una tarjeta debajo del texto.',
        'Pulsa **Guardar**. Los archivos se suben con la entrada.',
      ],
      paragraphs: [
        'Para quitar un archivo antes de guardar, pasa el puntero por su tarjeta (o llega a ella con el tabulador) y pulsa la × de su esquina.',
      ],
      screenshot: {
        id: 'attachments-composer',
        alt: 'El editor con dos archivos adjuntos que aparecen como tarjetas debajo del texto: una imagen de un huerto y un archivo de texto con una lista de semillas.',
        caption: 'Los archivos adjuntos esperan debajo del texto hasta que guardas.',
      },
    },
    {
      heading: 'Lo que puedes adjuntar',
      steps: [
        'Imágenes, grabaciones de audio, PDF y archivos de texto sin formato, de hasta 5 MB cada uno (los administradores de tu servidor pueden fijar otro tamaño: Thoughty indica el que se aplica cuando rechaza un archivo).',
        'Videos en MP4, WebM o QuickTime (`.mov`), de hasta 50 MB cada uno, o el tamaño que fijen los administradores de tu servidor.',
      ],
      paragraphs: [
        'Un archivo de otro tipo, o demasiado grande, no se adjunta. El formulario dice qué archivo y por qué, junto al botón.',
      ],
    },
    {
      heading: 'Imágenes en el texto',
      paragraphs: [
        'En una entrada en Markdown, una imagen puede ir dentro del texto en vez de debajo. Pulsa **Insertar en el texto** en su tarjeta, añade una breve descripción para quien no pueda verla y confirma.',
      ],
    },
  ],
  tips: [
    'Haz clic en una tarjeta para ver una vista previa del archivo.',
    'Un video muestra una imagen fija de sí mismo. El video solo se carga cuando pulsas reproducir.',
  ],
  limits: [
    'Los archivos son privados: nunca se muestran en el feed público, ni siquiera en una entrada pública.',
    '**Transcribir el audio** convierte una grabación en texto con IA, así que solo aparece mientras la IA está activada.',
  ],
};

export default article;
