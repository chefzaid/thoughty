import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-key-and-models',
  category: 'ai',
  title: 'Usar tu propia clave y elegir los modelos',
  summary: 'Usa la clave de IA del servidor o tu propia clave de OpenRouter, sigue lo que cuesta y elige un modelo para cada tarea.',
  route: '/profile',
  related: ['ai-overview', 'own-model', 'auto-tag', 'diary-ai-choice'],
  sections: [
    {
      heading: 'La clave del servidor o la tuya',
      paragraphs: [
        'En **Clave de API de OpenRouter**, una línea indica qué clave usan tus peticiones de IA: **Usando la clave del servidor** cuando tu servidor proporciona una, **Clave personal activa** cuando añadiste la tuya, o **No hay ninguna clave de API disponible**.',
      ],
      steps: [
        'Crea una clave en el sitio de OpenRouter (el enlace **Claves de OpenRouter** lo abre).',
        'Pégala en el campo de la clave y pulsa **Guardar la clave**.',
        'A partir de entonces, todas tus peticiones de IA usan tu clave y se facturan en tu cuenta de OpenRouter. **Quitar la clave** vuelve a la clave del servidor.',
      ],
      screenshot: {
        id: 'ai-configuration',
        alt: 'La sección Configuración de la IA: el campo Clave de API de OpenRouter con Usando la clave del servidor, el Modelo openai/gpt-4o-mini, el Límite de etiquetas automáticas en 0 y los modelos por tarea, cada uno en Usar el modelo predeterminado.',
        caption: 'Configuración de la IA, con la clave del servidor en uso.',
      },
    },
    {
      heading: 'Seguir tu uso',
      paragraphs: [
        'Con tu propia clave, el **Panel de uso** muestra los tokens, las peticiones y el costo de tu actividad en Thoughty en los últimos 30 días, en total y **Por tarea** (como **Etiquetas**, **Chat** o **Resúmenes**), y lo que tu clave ha gastado en OpenRouter.',
        'Las llamadas hechas antes de que Thoughty registrara la tarea de cada llamada aparecen como **Sin registrar**.',
      ],
    },
    {
      heading: 'Elegir los modelos',
      steps: [
        'Elige el **Modelo** predeterminado de la lista, o escribe su nombre.',
        'En **Modelos por tarea**, elige otro modelo para una tarea si quieres: etiquetas, correcciones de escritura, el chat de una entrada, el análisis del tono, los resúmenes, Inspírate o el tejido de los libros. **Usar el modelo predeterminado** conserva el predeterminado.',
        'Pulsa **Guardar los cambios** al final de la página.',
      ],
    },
  ],
  tips: [
    'Un modelo más pequeño es más barato y más rápido para las etiquetas y las correcciones de escritura; deja uno más potente para los chats y los libros.',
  ],
  limits: [
    'Tu clave se comprueba con OpenRouter antes de guardarse, se almacena cifrada y solo se muestra por sus últimos caracteres. No está en la descarga de tus datos.',
    'El panel de uso necesita tu propia clave.',
  ],
};

export default article;
