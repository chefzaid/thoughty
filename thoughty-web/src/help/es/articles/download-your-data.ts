import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'download-your-data',
  category: 'import-and-export',
  title: 'Descargar todos tus datos',
  summary: 'Obtén todo lo que Thoughty guarda sobre ti en un archivo JSON, y sabe lo que deja fuera.',
  route: '/profile',
  related: ['export-entries', 'recycle-bin', 'ai-key-and-models', 'delete-account', 'what-is-encrypted', 'shared-diaries'],
  sections: [
    {
      heading: 'Descargarlos',
      steps: [
        'Abre **Perfil** y busca la sección **Privacidad**.',
        'Pulsa **Descargar mis datos**. Se guarda un archivo JSON en tu dispositivo.',
      ],
    },
    {
      heading: 'Lo que contiene',
      policyLinks: [
        { label: 'Lo que guarda Thoughty', section: 'privacy-data' },
        { label: 'Lo que se queda en tu navegador', section: 'privacy-device' },
      ],
      paragraphs: [
        'Tus entradas, incluidas las de la papelera y las cápsulas del tiempo selladas, sus versiones anteriores, los detalles de tus archivos, tus ajustes, tus diarios y tus etiquetas, tus memorias, las personas, las etapas de la vida, las búsquedas guardadas, los eventos de calendario importados, el borrador de tu editor, los enlaces privados que creaste, tus chats con la IA sobre tus entradas, tus datos sociales (entre ellos los chats con la IA que compartiste bajo tus entradas) y el último año de actividad de la cuenta.',
      ],
    },
    {
      heading: 'Lo que deja fuera',
      paragraphs: [
        'Tu contraseña, tus sesiones y tus tokens, tu clave personal de IA, tus conexiones a la nube y los chats con la IA de un diario en **Solo mi propio modelo**, que se quedan en tu navegador. Los archivos en sí no están, solo sus detalles: exporta una **Carpeta Markdown con adjuntos (.zip)** para obtenerlos.',
      ],
    },
  ],
  tips: [
    'La descarga de tus datos aparece en la actividad de tu cuenta.',
    'Enumera los diarios compartidos que te pertenecen o en los que escribes, y contiene las entradas que escribiste en ellos; las entradas de otro miembro son suyas.',
  ],
  limits: [
    'Es un archivo para conservar o para leer, no para importar: para mover tus entradas, usa una exportación.',
  ],
};

export default article;
