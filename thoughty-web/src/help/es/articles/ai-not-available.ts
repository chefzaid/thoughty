import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-not-available',
  category: 'troubleshooting',
  title: 'Las funciones de IA faltan o no responden',
  summary: 'Por qué no aparece un botón de IA o se rechaza una petición de IA: el interruptor del servidor, la elección de un administrador para tu cuenta, la opción del diario, la clave o el proveedor.',
  route: '/profile',
  related: ['ai-overview', 'diary-ai-choice', 'ai-key-and-models', 'local-model-problems', 'feature-turned-off'],
  sections: [
    {
      heading: 'Los botones de IA han desaparecido en todas partes',
      paragraphs: [
        'Tu servidor desactivó la IA para todos. **Perfil** › **Configuración de la IA** dice entonces «Las funciones de IA están desactivadas por ahora. Todo lo demás funciona como siempre, y tu configuración de IA se conserva.» No se pierde nada: los botones vuelven cuando la IA se vuelve a activar.',
      ],
    },
    {
      heading: 'La IA está desactivada solo para tu cuenta',
      paragraphs: [
        '«Un administrador desactivó las funciones de IA de tu cuenta. Todo lo demás funciona como siempre.» Un administrador de tu servidor desactivó la IA para ti, por ejemplo después de un uso inusual: se rechaza toda petición de IA, también con tu propia clave, y las entradas se guardan con las etiquetas que les pusiste. **Configuración de la IA** dice entonces **IA desactivada para tu cuenta**, y tus notificaciones te avisaron cuando ocurrió.',
        'Tu diario, tu uso compartido y tu configuración de IA se conservan. Para preguntar el motivo, escribe desde la página Contacto. Cuando la IA vuelve a estar activada, tus notificaciones lo dicen y los botones de IA vuelven a funcionar.',
      ],
    },
    {
      heading: 'La IA funciona en un diario pero no en otro',
      paragraphs: [
        'Cada diario tiene su propia opción de **IA** en **Gestionar diarios**.',
      ],
      steps: [
        '**Desactivada**: ninguna función de IA lee el diario. Una petición dice «La IA está desactivada en este diario. Actívala en Gestionar diarios para usar la IA aquí.»',
        '**Preguntar cada vez**: una ventana muestra lo que se enviaría antes de cada petición. «Este diario pregunta antes de cada solicitud a la IA. Vuelve a intentarlo para ver lo que se enviaría y confirmarlo.»',
        '**Solo mi propio modelo**: la IA del diario va a tu propio servidor de modelos. «Este diario usa solo tu propio modelo de IA, así que Thoughty no envía su texto a su proveedor de IA. Recarga la página para usar tu modelo.»',
      ],
    },
    {
      heading: 'Una petición de IA falla',
      paragraphs: [
        '«No hay ninguna clave de API de OpenRouter configurada. Añade una en tu perfil para usar las funciones de IA.» Tu servidor no tiene clave de IA y tú tampoco: añade la tuya en **Configuración de la IA**, que dirá entonces **Clave personal activa**.',
        '«OpenRouter rechazó esta clave de API.» Tu clave es incorrecta o se revocó en OpenRouter: pega una nueva, o pulsa **Quitar la clave** para volver a la clave del servidor.',
        '«El servicio de IA no respondió correctamente. Vuelve a intentarlo más tarde.» El proveedor o el modelo tuvo un problema: vuelve a intentarlo en un momento, o elige otro modelo.',
      ],
    },
  ],
  limits: [
    'La IA necesita algo que leer: «Escribe algo en la entrada primero.» o «Etiqueta algunas entradas primero para inspirarte en ellas.»',
    'Las cápsulas del tiempo selladas y las entradas bloqueadas nunca se envían a la IA.',
    'El dictado en directo y las tarjetas de preguntas (**Sacar una tarjeta**) no necesitan IA y siguen funcionando.',
  ],
};

export default article;
