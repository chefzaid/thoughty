import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-problems',
  category: 'troubleshooting',
  title: 'Una importación falló o encontró duplicados',
  summary: 'Lo que significa el mensaje de una importación, cómo continuar una que se detuvo, y cómo se encuentran y se dejan fuera los duplicados.',
  route: '/import-export?section=import',
  related: ['import-files', 'import-day-one', 'import-daily-notes', 'import-google-keep', 'find-duplicates'],
  sections: [
    {
      heading: 'Se rechaza un archivo',
      paragraphs: [
        '«Este archivo supera el límite de importación.» Un archivo de texto, JSON o Markdown puede ocupar hasta 5 MB: divídelo. «Este archivo tiene más entradas de las que permite una importación. Divídelo y vuelve a intentarlo.» Una importación admite hasta 10 000 entradas. «El archivo que quieres importar está vacío.» Comprueba que elegiste el archivo correcto.',
        'Un archivo CSV: «Este archivo CSV no es una exportación de Thoughty: su primera línea no es el encabezado que escribe Thoughty. Solo se puede importar la exportación CSV de Thoughty.» Los demás archivos CSV no se leen. «Este archivo CSV está dañado: un campo entre comillas nunca se cierra. Vuelve a exportarlo desde Thoughty.»',
        'Un archivo Markdown (.zip): «Este archivo no es un ZIP que Thoughty pueda leer: puede estar dañado, cifrado o comprimido de otra forma.» «Este archivo ZIP no contiene ninguna entrada de Thoughty. Elige el archivo Markdown (ZIP) que exportó Thoughty.» «Este archivo ZIP contiene una ruta que sale de su carpeta, así que no se abrió.» «Este archivo ZIP contiene demasiados archivos o descomprimido ocupa demasiado para una importación. Exporta un diario cada vez.» Un archivo comprimido puede ocupar hasta 50 MB, tener 30 000 archivos y ocupar 512 MB una vez descomprimido.',
        'La vista previa se conserva cuando se rechaza un archivo, para que puedas volver a intentarlo. Un archivo de texto cuyas entradas no se encuentran puede necesitar otra **Configuración del formato**.',
      ],
    },
    {
      heading: 'Se detuvo una importación desde otra aplicación',
      paragraphs: [
        '«No se pudo leer la exportación. Vuelve a exportarla.» El archivo está dañado o no es la exportación de la aplicación. «La importación se detuvo», con el motivo: vuelve a elegir la misma exportación, y continúa donde se detuvo, sin traer dos veces lo que ya está. «Estas entradas ya se están importando.» Otra pestaña las está importando: espera a que termine.',
        'Los archivos que no se pudieron adjuntar aparecen con el motivo: superan el límite de tamaño (50 MB para un video, 5 MB en los demás casos), o tienen un formato que este navegador no puede leer.',
      ],
    },
    {
      heading: 'Duplicados',
      paragraphs: [
        'Antes de importar un archivo, su **Resumen de la vista previa** cuenta los duplicados: las entradas que ya tienes en ese diario en la misma fecha y con el mismo texto. Deja marcada **Omitir las entradas duplicadas** para dejarlos fuera. Una importación desde otra aplicación omite lo que ya trajo, y lo cuenta como **Ya importadas**.',
        'Para las entradas que se parecen sin ser iguales, **Buscar duplicados** en las herramientas del diario las compara con IA y te deja revisar cada par antes de eliminar una.',
      ],
    },
  ],
  limits: [
    'Un archivo solo trae texto: las imágenes y los archivos llegan con las importaciones desde otras aplicaciones, y con el archivo Markdown (.zip) de Thoughty.',
    'Un archivo de notas diarias o de notas de Google Keep de más de 50 000 archivos o 200 MB es demasiado grande para importarlo de una vez: divídelo.',
  ],
};

export default article;
