import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-day-one',
  category: 'import-and-export',
  title: 'Pasarte desde Day One o Journey',
  summary: 'Importa una exportación de Day One o Journey con sus títulos, etiquetas, lugares, fotos, grabaciones y videos.',
  route: '/import-export?section=import',
  related: ['import-daily-notes', 'import-google-keep', 'import-files', 'diaries', 'import-problems'],
  sections: [
    {
      heading: 'Importar la exportación',
      steps: [
        'En Day One, exporta tus diarios en JSON (un `.zip`). En Journey, exporta un ZIP.',
        'En Thoughty, abre **Datos** › **Importar/Exportar** y pulsa **Importar**.',
        'En **Desde otra aplicación**, deja **Day One o Journey** y pulsa **Elegir una exportación**.',
        'Revisa lo que se encontró: las entradas, los diarios, las fotos y las grabaciones, y las fechas que abarcan.',
        'En **¿Adónde van las entradas?**, elige un diario para todo, o un diario para cada diario de origen.',
        'Pulsa **Empezar la importación**, y deja la página abierta hasta que diga **Importación terminada**.',
      ],
      screenshot: {
        id: 'app-import-preview',
        alt: 'El panel Desde otra aplicación después de leer una exportación de Day One: 2 entradas, 2 diarios y 1 foto, escritas del 2 de abril de 2019 al 14 de julio de 2023, la elección entre todo en Personal y un diario para cada diario de origen, y el botón Empezar la importación.',
        caption: 'La exportación se lee primero en tu navegador; no se envía nada hasta que empiezas.',
      },
    },
    {
      heading: 'Lo que se trae',
      paragraphs: [
        'Cada entrada conserva su fecha y su hora, su título, sus etiquetas, su estrella de favorita y su lugar, y el estado de ánimo de Journey. Las fotos, las grabaciones y los videos se adjuntan a su entrada, y una foto de Day One colocada en el texto se queda donde estaba.',
        'Las entradas importadas son privadas. Volver a importar más tarde la misma exportación omite lo que ya está, así que una importación detenida continúa donde se quedó.',
      ],
    },
  ],
  tips: [
    '**Detener** interrumpe la importación. Elige de nuevo la misma exportación para continuar.',
  ],
  limits: [
    'Las fotos de más de 5 MB se reducen. Un video de más de 50 MB no se importa; el resumen lo indica con el motivo.',
    'La exportación se lee en tu navegador: a Thoughty solo se envían las entradas y sus archivos.',
  ],
};

export default article;
