import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'share-as-image',
  category: 'sharing-and-social',
  title: 'Compartir una entrada como imagen',
  summary: 'Convierte una entrada, o unas líneas de ella, en una imagen para publicarla en otro sitio.',
  route: '/journal',
  related: ['private-share-links', 'entry-visibility', 'the-feed'],
  sections: [
    {
      heading: 'Crear la imagen',
      steps: [
        'En la entrada, abre **Más acciones** › **Compartir como imagen**. En tus propias entradas del feed, pulsa **Compartir como imagen** bajo la entrada.',
        'Recorta el **Texto de la tarjeta** al fragmento que quieras, o deja la entrada entera. **Usar toda la entrada** lo vuelve a poner todo.',
        'Elige si quieres **Mostrar el título**, y la marca «— Thoughty».',
        'Elige los **Colores** (**Claro**, **Oscuro** o **Violeta**) y el **Tamaño** (**Cuadrado** o **Vertical**).',
        'Pulsa **Descargar el PNG**, **Copiar la imagen**, o **Compartir…** si tu dispositivo puede compartir.',
      ],
      screenshot: {
        id: 'share-image-dialog',
        alt: 'La ventana Compartir como imagen: una tarjeta cuadrada clara que cita Paseo junto al río con su fecha, el 13 de mayo de 2026, y la marca Thoughty, junto al campo Texto de la tarjeta, Mostrar el título, Mostrar la marca, Colores y Tamaño, y los botones Cerrar, Copiar la imagen y Descargar el PNG.',
        caption: 'Selecciona antes un texto de la entrada, y la tarjeta empieza con él.',
      },
    },
  ],
  tips: [
    'Si la entrada nombra a personas, Thoughty ofrece reemplazar sus nombres en la tarjeta antes de que salga de la ventana. Solo cambia el texto de la tarjeta, no la entrada.',
  ],
  limits: [
    'La imagen se dibuja en tu navegador: no se envía nada a Thoughty ni a ningún otro sitio.',
    'Cualquiera que vea la imagen puede leer su texto, aunque la entrada sea privada.',
  ],
};

export default article;
