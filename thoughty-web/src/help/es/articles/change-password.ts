import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'change-password',
  category: 'privacy-and-account',
  title: 'Cambiar o restablecer tu contraseña',
  summary: 'Cambia tu contraseña en tu perfil, o elige una nueva desde un enlace enviado por correo si la olvidaste.',
  route: '/profile',
  related: ['sign-in', 'active-sessions', 'two-factor', 'cant-sign-in'],
  sections: [
    {
      heading: 'Cambiarla',
      steps: [
        'Abre **Perfil** y busca la sección **Privacidad**.',
        'Escribe tu **Contraseña actual**, luego la **Contraseña nueva** y la misma en **Confirmar la contraseña nueva**.',
        'Pulsa **Cambiar la contraseña**.',
      ],
      paragraphs: [
        'Una contraseña nueva necesita al menos 8 caracteres, con una mayúscula, una minúscula, un número y un símbolo; la regla está escrita bajo el campo.',
        'Cambiarla cierra todas las sesiones de tu cuenta: tus otros dispositivos se desconectan en el acto, y este te pide que vuelvas a iniciar sesión con la contraseña nueva en un plazo de 15 minutos.',
      ],
    },
    {
      heading: 'Restablecer una contraseña olvidada',
      steps: [
        'En la página de inicio de sesión, pulsa **¿Olvidaste tu contraseña?**.',
        'Escribe tu correo y pulsa **Enviar el enlace**. La página dice lo mismo para cualquier dirección, para que nadie sepa cuáles tienen una cuenta.',
        'Abre el enlace del correo. Funciona una vez, durante una hora, y solo funciona el enlace más reciente.',
        'En **Elige una nueva contraseña**, escríbela dos veces y pulsa **Guardar la nueva contraseña**. Se cierran las sesiones de todos los dispositivos, este incluido; inicia sesión con la contraseña nueva (y tu código, si la autenticación en dos pasos está activada).',
      ],
    },
  ],
  tips: [
    '¿Hay algo en la actividad de tu cuenta que no reconoces? Cambia tu contraseña y luego pulsa **Cerrar las demás sesiones**.',
  ],
  limits: [
    'Una cuenta que inicia sesión con el inicio de sesión único o con Google no tiene contraseña que cambiar: «Esta cuenta no tiene contraseña que cambiar, porque inicia sesión con otro proveedor.»',
    'Un enlace usado o caducado dice «Este enlace para restablecer la contraseña no es válido, caducó o ya se usó.» y pide tu correo para enviar uno nuevo.',
    'Se pueden pedir enlaces para restablecerla 3 veces por hora.',
  ],
};

export default article;
