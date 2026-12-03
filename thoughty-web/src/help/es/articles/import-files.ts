import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-files',
  category: 'import-and-export',
  title: 'Importar entradas desde un archivo',
  summary: 'Trae entradas desde un archivo de texto, JSON o Markdown, o desde la exportación CSV o el archivo Markdown del propio Thoughty, y revisa los duplicados antes de guardar nada.',
  route: '/import-export?section=import',
  related: ['export-entries', 'import-day-one', 'import-daily-notes', 'cloud-sync', 'import-problems', 'shared-diaries', 'also-in-other-diaries'],
  sections: [
    {
      heading: 'Importar un archivo',
      steps: [
        'En el diario, elige el diario al que deben ir las entradas.',
        'Abre **Datos** › **Importar/Exportar** y pulsa **Importar**.',
        'Pulsa **Elegir un archivo** y elige un archivo `.txt`, `.json` o `.md`, un archivo `.csv` exportado por Thoughty, o el archivo Markdown `.zip` exportado por Thoughty. Su formato se reconoce solo.',
        'Lee el **Resumen de la vista previa**: las entradas encontradas, los duplicados de entradas que ya tienes y, en un archivo comprimido, los archivos que adjuntar. Deja marcada **Omitir las entradas duplicadas** para dejar fuera los duplicados.',
        'Pulsa **Importar las entradas**.',
      ],
      screenshot: {
        id: 'import-preview',
        alt: 'La sección Importar para el diario Personal con los archivos que acepta, un enlace a lo que devuelve cada importación y su botón Elegir un archivo, y un Resumen de la vista previa con 6 entradas encontradas y 2 duplicados encontrados, Omitir las entradas duplicadas marcada y el botón Importar las entradas.',
        caption: 'No se guarda nada hasta que pulsas Importar las entradas.',
      },
    },
    {
      heading: 'Recuperar entera una exportación de Thoughty',
      paragraphs: [
        'Thoughty importa todas las exportaciones que crea como archivo. La exportación CSV vuelve con la fecha, la hora, el título, el estado de ánimo y las emociones, el diario y los otros diarios, las etiquetas, la visibilidad (cuando se exportó), las marcas de favorita y archivada, el formato y el texto de cada entrada, sus listas de tareas incluidas. Solo se lee el propio archivo CSV de Thoughty: un archivo CSV de otro origen se rechaza, ya que su primera línea no es la cabecera que escribe Thoughty.',
        'La **Carpeta Markdown con adjuntos (.zip)** vuelve con todo eso y con los archivos de las entradas: las imágenes, las grabaciones con sus transcripciones, los videos y los documentos se vuelven a adjuntar a sus entradas, y una imagen que el texto colocaba se vuelve a colocar. Un archivo de un tipo que Thoughty no guarda, o que supera el límite de tamaño de su tipo, se deja fuera, y el resumen lo cuenta.',
      ],
    },
    {
      heading: 'Ajustar la disposición de un archivo de texto',
      paragraphs: [
        'Un archivo de texto tiene que indicar dónde empieza cada entrada, su fecha y sus etiquetas. En **Configuración del formato**, ajusta el **Formato de la fecha**, los separadores, los corchetes de las etiquetas y dónde van los **Títulos de las entradas** para que coincidan con tu archivo, y pulsa **Guardar la configuración del formato**. Una exportación en Texto usa la misma disposición, así que un archivo exportado desde Thoughty se importa tal cual.',
      ],
    },
  ],
  tips: [
    'Puedes importar en un diario compartido contigo: las entradas que importas son tuyas, y empiezan siendo privadas.',
    'Una exportación JSON de Thoughty devuelve las entradas con sus fechas, sus etiquetas y su formato.',
    'Una exportación de Thoughty devuelve una entrada a los otros diarios en los que se mostraba, y crea los diarios que te falten; el resumen dice cuántos.',
    'Un archivo comprimido abierto y guardado de nuevo en otra aplicación se sigue importando, siempre que cada entrada conserve su encabezado (front matter).',
  ],
  limits: [
    'Un archivo puede ocupar hasta 5 MB, y un archivo Markdown (.zip) hasta 50 MB (un administrador puede bajar ese límite). Exporta un diario cada vez si tu diario es más grande.',
    'Solo el archivo Markdown trae archivos: desde un archivo de texto, JSON, Markdown o CSV, una entrada que colocaba una imagen conserva la descripción de la imagen.',
    'Ningún archivo dice con quién se compartió una entrada, cuándo se abre una cápsula del tiempo ni quién escribió una entrada de un diario compartido: una entrada importada que estaba compartida con personas seleccionadas vuelve como privada, una sellada vuelve abierta, y todas las entradas que importas son tuyas.',
    'Los lugares solo vuelven desde una exportación JSON, y solo cuando se hizo con **Incluir los lugares**.',
    'Si se rechaza el archivo, la página dice por qué y conserva la vista previa, para que puedas volver a intentarlo.',
  ],
};

export default article;
