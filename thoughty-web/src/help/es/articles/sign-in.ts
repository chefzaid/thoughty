import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'sign-in',
  category: 'privacy-and-account',
  title: 'Iniciar y cerrar sesión',
  summary: 'Inicia sesión con tu correo o tu nombre de usuario, un código de inicio de sesión o el inicio de sesión único, y cierra sesión para que no quede nada tuyo en la pantalla.',
  route: '/login',
  related: ['create-account', 'cant-sign-in', 'two-factor', 'active-sessions', 'change-password'],
  sections: [
    {
      heading: 'Iniciar sesión',
      steps: [
        'En la página de inicio, pulsa **Iniciar sesión**.',
        'Escribe tu **Correo o nombre de usuario** y tu **Contraseña**. Las mayúsculas y las minúsculas no importan en el correo ni en el nombre de usuario.',
        'Pulsa **Iniciar sesión**. Se abre el diario.',
      ],
    },
    {
      heading: 'Con la autenticación en dos pasos',
      paragraphs: [
        'Si activaste la autenticación en dos pasos, la página pide después el código de 6 cifras que envió a tu correo. Escríbelo en **Código de verificación** y pulsa **Verificar e iniciar sesión**. **Volver a enviar el código** envía uno nuevo. Cada intento de inicio de sesión dura 10 minutos: después, vuelve a empezar con tu contraseña.',
      ],
    },
    {
      heading: 'Con el inicio de sesión único o Google',
      paragraphs: [
        'Donde tu servidor está configurado para ello, la página de inicio de sesión también ofrece **Continuar con SSO** y **Continuar con Google**. Si ya tienes una cuenta con la misma dirección de correo verificada, inicias sesión en esa cuenta; si no, se crea una cuenta nueva con el nombre que da tu proveedor.',
      ],
    },
    {
      heading: 'Cerrar sesión',
      paragraphs: [
        'Pulsa **Cerrar sesión**, junto a tu perfil en el menú. Se cierra la sesión en el acto, en todas las pestañas de este navegador, y no queda nada de tu diario en la página: quien inicie sesión después en este navegador solo ve lo suyo.',
        'Una sesión que no usas durante 7 días termina sola, igual que una que cierras desde otro dispositivo o que terminas al cambiar tu contraseña. Thoughty te pide entonces que vuelvas a iniciar sesión.',
      ],
    },
  ],
  tips: [
    '¿Olvidaste tu contraseña? Pulsa **¿Olvidaste tu contraseña?** en la página de inicio de sesión.',
    'En una computadora compartida, cierra sesión al terminar, y usa **Desenfocar el texto de las entradas** mientras alguien mira.',
  ],
  limits: [
    'Después de 5 intentos de inicio de sesión en 15 minutos, la página dice «Demasiados intentos. Espera un momento y vuelve a intentarlo.»',
    'Una cuenta que inicia sesión con el inicio de sesión único o con Google no tiene contraseña de Thoughty, salvo que ya la tuviera antes.',
  ],
};

export default article;
