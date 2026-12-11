import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'verify-email',
  category: 'privacy-and-account',
  title: 'Verificar o añadir tu dirección de correo',
  summary: 'Confirma tu dirección para que Thoughty pueda enviarte los códigos de inicio de sesión, los enlaces para restablecer la contraseña y los correos que elijas, o añade una a una cuenta que no la tiene.',
  route: '/profile',
  related: ['create-account', 'email-not-arriving', 'two-factor', 'email-choices'],
  sections: [
    {
      heading: '¿Está verificada tu dirección?',
      paragraphs: [
        'Arriba de **Perfil**, una insignia **Verificado** junto a tu nombre significa que tu dirección está confirmada. Una cuenta creada desde el correo de registro, con Google o con el inicio de sesión único está verificada desde el principio.',
        'Hace falta una dirección verificada para los códigos de dos pasos, para los correos que eliges en **Perfil** y para la pregunta semanal de las memorias.',
      ],
    },
    {
      heading: 'Verificarla',
      steps: [
        'En **Perfil**, pulsa **Volver a enviar el correo de verificación** junto a tu nombre.',
        'Abre el enlace del correo. Funciona una vez, durante 24 horas.',
        'La página dice «Tu correo está verificado.» Pulsa **Continuar a Thoughty**.',
      ],
    },
    {
      heading: 'Añadir una dirección a una cuenta que no la tiene',
      paragraphs: [
        'Algunas cuentas antiguas no tienen dirección de correo. Al iniciar sesión, se abren en **Añade tu dirección de correo** en lugar del diario.',
      ],
      steps: [
        'Escribe una dirección que puedas leer y pulsa **Enviar el enlace de confirmación**.',
        'Abre el enlace del correo (funciona una vez, durante 24 horas). La dirección queda guardada, ya verificada, y se abre el diario.',
        'De vuelta en la página, **Ya abrí el enlace** vuelve a comprobarlo, **Volver a enviar el enlace** envía uno nuevo, y **Usar otro correo** te permite cambiar la dirección.',
      ],
    },
  ],
  tips: [
    'Los correos sobre tu cuenta se escriben en el idioma de **Perfil** › **Apariencia**.',
  ],
  limits: [
    'Una dirección que usa otra cuenta, o una a la que no puede llegar ningún correo, se rechaza: «Ningún correo puede llegar a esta dirección. Escribe una dirección que puedas leer.»',
    'Si el enlace es demasiado antiguo o ya se usó, la página dice «Este enlace de verificación no es válido o caducó.» Pide uno nuevo.',
    'Si los correos no pueden salir durante un rato, la página dice «No podemos enviar correos en este momento. Vuelve a intentarlo más tarde.»',
  ],
};

export default article;
