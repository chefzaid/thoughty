import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'places',
  category: 'writing',
  title: 'Añadir un lugar a una entrada',
  summary: 'Añade un lugar a una entrada, escrito o tomado de la ubicación de tu dispositivo cuando lo pides, y mantenlo privado.',
  route: '/profile',
  related: ['composer', 'export-entries', 'make-a-book', 'import-day-one', 'privacy-blur'],
  sections: [
    {
      heading: 'Activar los lugares',
      steps: [
        'Abre **Perfil** › **Apariencia**.',
        'Activa **Lugares en las entradas**.',
        'Pulsa **Guardar los cambios**. El editor y el editor de entradas tienen ahora un campo **Lugar**.',
      ],
    },
    {
      heading: 'Añadir un lugar',
      steps: [
        'En el editor, escribe el lugar en **Lugar**, como un pueblo, un café o un sendero, con hasta 200 caracteres.',
        'O pulsa **Usar mi ubicación**: tu navegador pregunta una vez si Thoughty puede saber dónde estás y añade las coordenadas junto al nombre. **Quitar las coordenadas** las elimina.',
        'Guarda la entrada. Su tarjeta en el diario muestra el lugar.',
      ],
      screenshot: {
        id: 'entry-place',
        alt: 'El editor con el campo Lugar relleno con El faro viejo, debajo del estado de ánimo, junto al botón Usar mi ubicación.',
        caption: 'Un lugar, escrito en el editor.',
      },
      paragraphs: [
        'La posición de tu dispositivo solo se lee cuando pulsas **Usar mi ubicación**, nunca en otro momento. Si se deniega el acceso o no se encuentra la posición, el campo lo dice y aún puedes escribir el lugar.',
      ],
    },
  ],
  tips: [
    'Las entradas importadas de Day One y Journey conservan sus lugares. El editor muestra el campo para una entrada que tiene uno, incluso con el ajuste desactivado, para que puedas cambiarlo o borrarlo.',
    'Una cápsula del tiempo sellada mantiene oculto su lugar junto con lo demás, y lo muestra al abrirse.',
  ],
  limits: [
    'Un lugar es privado. Nunca aparece en el feed ni a través de un enlace privado para compartir, y la sincronización en la nube y las exportaciones lo dejan fuera, salvo una exportación JSON hecha con **Incluir los lugares**. Un libro solo lo imprime con **Mostrar los lugares de las entradas** marcado.',
    'El lugar del editor se queda en este dispositivo, como su fecha y su hora: no forma parte del borrador que te ofrecen tus otros dispositivos.',
    'No hay mapa ni tiempo meteorológico.',
  ],
};

export default article;
