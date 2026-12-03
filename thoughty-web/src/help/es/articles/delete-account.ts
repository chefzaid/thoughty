import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'delete-account',
  category: 'privacy-and-account',
  title: 'Eliminar tu cuenta',
  summary: 'Lo que hace eliminar tu cuenta, cómo hacerlo y lo que pasa en los 30 días siguientes.',
  route: '/profile',
  related: ['download-your-data', 'export-entries', 'what-is-encrypted', 'contact-support', 'shared-diaries'],
  sections: [
    {
      heading: 'Antes de empezar',
      paragraphs: [
        'Eliminar tu cuenta no se puede deshacer desde la aplicación. Guarda antes lo que quieras conservar: **Descargar mis datos**, en la misma sección, da un archivo con todo, y una exportación conserva tus entradas en un formato que puedes leer o importar en otro sitio.',
      ],
    },
    {
      heading: 'Eliminarla',
      steps: [
        'Abre **Perfil** y desplázate hasta el final de la sección **Privacidad**.',
        'Pulsa **Eliminar la cuenta** y lee el aviso.',
        'Escribe `DELETE` en el primer campo y, si inicias sesión con contraseña, tu contraseña en el segundo.',
        'Pulsa **Confirmar la eliminación**.',
      ],
      screenshot: {
        id: 'delete-account',
        alt: 'La parte Eliminar la cuenta del perfil: el aviso de que la acción no se puede deshacer y de que todo se eliminará para siempre en un plazo de 30 días, los campos Escribe DELETE para confirmar y Escribe tu contraseña, y los botones Cancelar y Confirmar la eliminación.',
        caption: 'No pasa nada hasta que escribes DELETE y lo confirmas.',
      },
    },
    {
      heading: 'Lo que pasa después',
      paragraphs: [
        'Se cierra tu sesión en el acto, en todos los dispositivos, y ya no puedes iniciar sesión. Tus tokens de acceso dejan de funcionar, sales de tus conversaciones en grupo y un correo confirma la eliminación.',
        'En un plazo de 30 días, tu cuenta y todo lo que contiene se borran para siempre: las entradas, los archivos, los diarios y los ajustes, y también tus comentarios, tus me gusta y tus seguimientos.',
      ],
      policyLinks: [{ label: 'Cuánto tiempo guarda Thoughty cada tipo de dato', section: 'privacy-retention' }],
    },
  ],
  limits: [
    'Iniciar sesión en una cuenta eliminada falla. Con Google o con el inicio de sesión único, dice «Esta cuenta se eliminó. Contacta con el soporte si crees que es un error.»',
    'Si no lo pediste tú, escribe enseguida desde la página Contacto, como dice el correo.',
    'Eliminar tu cuenta te saca a la vez de todos los diarios compartidos. Los coautores de tus diarios recuperan sus entradas en su propio diario predeterminado, y lo que escribiste en los diarios de otros se elimina con tu cuenta.',
  ],
};

export default article;
