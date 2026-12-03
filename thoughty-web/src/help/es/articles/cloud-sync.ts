import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'cloud-sync',
  category: 'import-and-export',
  title: 'Sincronizar con Google Drive, OneDrive o Dropbox',
  summary: 'Envía exportaciones a tu almacenamiento en la nube, cuando quieras o de forma programada, e importa archivos desde él.',
  route: '/import-export',
  related: ['export-entries', 'import-files', 'book-versions', 'feature-turned-off'],
  sections: [
    {
      heading: 'Conectar un servicio en la nube',
      steps: [
        'Abre **Perfil** y busca **Proveedores en la nube**.',
        'Pulsa **Conectar** junto a Google Drive, OneDrive o Dropbox, y autoriza a Thoughty en la propia página del servicio.',
      ],
    },
    {
      heading: 'Subir ahora, o de forma programada',
      steps: [
        'En el diario, elige el diario que sincronizar, o **Todos los diarios**, y abre **Datos** › **Importar/Exportar**.',
        'En **Sincronización en la nube**, en la tarjeta de un servicio conectado, elige el **Formato** y pulsa **Subir la exportación**.',
        'En **Sincronización programada**, elige la **Frecuencia** (cada 6 o 12 horas, cada día o cada semana) y el formato, y pulsa **Activar la programación**.',
        '**Sincronizar ahora** sincroniza en el acto. **Desactivar la programación** detiene la programación.',
      ],
      screenshot: {
        id: 'cloud-sync',
        alt: 'La tarjeta de Google Drive con su botón Subir la exportación, y en Sincronización programada: La sincronización programada está activa, las horas de la última y la próxima sincronización, una frecuencia diaria en JSON con la visibilidad incluida, y los botones Activar la programación, Desactivar la programación y Sincronizar ahora.',
        caption: 'Google Drive, sincronizado cada día en JSON.',
      },
      paragraphs: [
        'Una sincronización programada se omite cuando nada ha cambiado desde la anterior. El archivo lleva el nombre del diario y la fecha de tu propio día.',
      ],
    },
    {
      heading: 'Importar desde la nube',
      paragraphs: [
        'En **Importar**, **Importar desde la nube** muestra los archivos de un servicio conectado: elige uno para importar sus entradas, como harías con un archivo de tu dispositivo.',
      ],
    },
  ],
  tips: [
    'Un libro se puede subir directamente a un servicio conectado con **Subir el libro**.',
  ],
  limits: [
    'Las subidas a la nube son archivos de texto, JSON o Markdown.',
    'Un servicio para el que tu servidor no está configurado no se puede conectar, y lo indica.',
    'El servidor puede desactivar la sincronización en la nube. Tus conexiones y tus programaciones se conservan, y la sincronización se reanuda cuando vuelve.',
  ],
};

export default article;
