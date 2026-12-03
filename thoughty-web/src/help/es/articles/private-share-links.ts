import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'private-share-links',
  category: 'sharing-and-social',
  title: 'Compartir una entrada con un enlace privado',
  summary: 'Crea un enlace que permite a una persona leer una entrada sin cuenta, durante el tiempo que elijas, sin hacerla pública.',
  route: '/journal',
  related: ['entry-visibility', 'share-as-image', 'book-versions', 'attachments', 'sharing-paused'],
  sections: [
    {
      heading: 'Crear un enlace',
      steps: [
        'En la entrada, abre **Más acciones** › **Compartir en privado…**.',
        'Elige cuándo **El enlace caduca**: en 1, 7 o 30 días, o un día de hasta un año más adelante.',
        'Si quieres, pon un **Límite de vistas**, una **Nota para ti** para distinguir tus enlaces, y si quieres **Mostrar el estado de ánimo** y **Mostrar las etiquetas** (los dos ocultos salvo que los marques).',
        'Pulsa **Crear el enlace**, luego **Copiar el enlace** y envíalo. El enlace solo se muestra esta vez.',
      ],
      screenshot: {
        id: 'share-link-dialog',
        alt: 'La ventana Compartir en privado para la entrada Un comienzo tranquilo: El enlace caduca en En 7 días, Límite de vistas, Nota para ti, Mostrar el estado de ánimo y Mostrar las etiquetas, el botón Crear el enlace, y en Enlaces activos un enlace Para mamá, que caduca el 21 de mayo de 2026, con 1 de 3 vistas y un botón Revocar.',
        caption: 'La ventana también muestra los enlaces activos de la entrada.',
      },
    },
    {
      heading: 'Lo que ve el lector',
      paragraphs: [
        'Una página con la fecha, el título y el texto de la entrada, y sus imágenes, videos, grabaciones y archivos, en el idioma y el tema de su navegador. Nada más de Thoughty, y la entrada se queda fuera del feed.',
      ],
    },
    {
      heading: 'Detener un enlace',
      paragraphs: [
        'Vuelve a abrir **Compartir en privado…** y pulsa **Revocar** junto al enlace en **Enlaces activos**. Deja de funcionar en el acto.',
      ],
    },
  ],
  limits: [
    'Un enlace deja de funcionar cuando caduca, agota sus vistas o se revoca, y para siempre cuando la entrada va a la papelera. El lector ve entonces «Este enlace no está disponible», sea cual sea el motivo.',
    'Una cápsula del tiempo no se puede compartir mientras está sellada, y los enlaces de una entrada bloqueada dejan de abrirse mientras está bloqueada.',
    'Puedes tener hasta 100 enlaces activos.',
    'Mientras tu servidor ha pausado el uso compartido, no se puede crear ningún enlace y los lectores ven «Compartir está en pausa»; los enlaces vuelven tal como estaban.',
  ],
};

export default article;
