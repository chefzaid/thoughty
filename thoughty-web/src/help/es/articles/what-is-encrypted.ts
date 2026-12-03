import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'what-is-encrypted',
  category: 'privacy-and-account',
  title: 'Qué está cifrado y qué no',
  summary: 'Una explicación sincera de cómo se protege tu diario: en el camino, en el servidor, y lo que hace el bloqueo con PIN.',
  related: ['pin-lock', 'download-your-data', 'ai-overview', 'delete-account'],
  sections: [
    {
      heading: 'En el camino',
      paragraphs: [
        'Thoughty solo se sirve por HTTPS, así que lo que escribes va cifrado entre tu navegador y el servidor.',
      ],
    },
    {
      heading: 'En el servidor',
      policyLinks: [{ label: 'Dónde se alojan tus datos', section: 'privacy-hosting' }],
      paragraphs: [
        'Tus entradas, títulos, borradores y archivos se guardan tal como los escribiste: Thoughty no los cifra por sí mismo, y no tienen cifrado de extremo a extremo. Las personas que gestionan la base de datos de tu servidor podrían técnicamente leerlos. A través de Thoughty, solo tú puedes leerlos, salvo que los compartas.',
        'Tu clave personal de IA y tus conexiones al almacenamiento en la nube están cifradas. Tu contraseña y tu PIN nunca se guardan, solo un hash irreversible de cada uno, y tus sesiones y tus tokens de acceso también se guardan solo como hashes.',
      ],
    },
    {
      heading: 'El bloqueo con PIN',
      paragraphs: [
        'Un bloqueo con PIN oculta diarios y entradas tras tu PIN en Thoughty y los deja fuera de la búsqueda, los correos, las funciones de IA y las exportaciones mientras están bloqueados. No es cifrado: el texto se queda en el servidor tal como estaba.',
      ],
    },
    {
      heading: 'Lo que sale de Thoughty',
      policyLinks: [
        { label: 'Todos los servicios que reciben tus datos, y lo que reciben', section: 'privacy-processors' },
        { label: 'Cuánto tiempo guarda Thoughty cada tipo de dato', section: 'privacy-retention' },
      ],
      paragraphs: [
        'Solo lo que pides. El texto que necesita una función de IA va al proveedor de IA cuando la usas. Los correos «Un día como hoy» y del resumen mensual pueden mostrar el título y los primeros 200 caracteres de una entrada, y el correo no tiene cifrado de extremo a extremo. La sincronización en la nube y las exportaciones van adonde las envías.',
      ],
    },
  ],
  tips: [
    'Mantén un diario lejos de la IA con su opción de **IA** en **Gestionar diarios**.',
  ],
  limits: [
    'Thoughty no guarda ninguna dirección IP en la actividad de tu cuenta, y sus registros de peticiones no contienen texto de entradas.',
  ],
};

export default article;
