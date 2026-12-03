import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'own-model',
  category: 'ai',
  title: 'Usar tu propio modelo y transcribir en tu dispositivo',
  summary: 'Envía la IA de un diario a un modelo que gestionas tú, como Ollama, y convierte sus grabaciones en texto sin que salgan de tu dispositivo.',
  route: '/profile',
  related: ['diary-ai-choice', 'ai-key-and-models', 'attachments', 'dictation', 'local-model-problems'],
  sections: [
    {
      heading: 'Conectar tu servidor de modelos',
      steps: [
        'Ejecuta un servidor compatible con OpenAI, como Ollama, LM Studio o llama.cpp, y descarga un modelo en él.',
        'Permite la dirección de Thoughty en ese servidor: en Ollama, pon esa dirección en `OLLAMA_ORIGINS`; en LM Studio, activa CORS.',
        'En **Perfil** › **Configuración de la IA**, en **Tu propio modelo**, rellena la **Dirección del servidor** (como `http://localhost:11434/v1` para Ollama) y el nombre del **Modelo**. Añade una **Clave de API (opcional)** solo si tu servidor la pide.',
        'Pulsa **Probar la conexión** y luego **Guardar el servidor de modelos**.',
      ],
      screenshot: {
        id: 'local-model-panel',
        alt: 'El panel Tu propio modelo con la dirección del servidor http://localhost:11434/v1, el modelo llama3.2:latest, un campo de clave de API vacío, los botones Guardar el servidor de modelos y Probar la conexión, y el mensaje Conectado: llama3.2:latest está listo en tu servidor.',
        caption: 'Un servidor de modelos en esta computadora, probado y listo.',
      },
      paragraphs: [
        'Cuando algo falla, **Probar la conexión** dice qué: no se puede llegar al servidor, no permite este sitio (muestra la dirección que hay que permitir), rechazó la clave o no tiene el modelo.',
      ],
    },
    {
      heading: 'Usarlo en un diario',
      paragraphs: [
        'En **Gestionar diarios**, pon la **IA** del diario en **Solo mi propio modelo**. Su **Reformular**, **Etiquetar automáticamente** y el etiquetado al guardar, **Resumir la entrada**, **Hablar con la IA**, **Inspírate**, **Reformular** en bloque y, para unas memorias en él, las preguntas de seguimiento van entonces desde tu navegador directamente a tu servidor, nunca a través de Thoughty. No se pide confirmación, ya que el servidor es tuyo.',
        'El chat de una entrada se guarda solo en este navegador, y se borra al cerrar sesión.',
      ],
    },
    {
      heading: 'Las grabaciones se transcriben en este dispositivo',
      paragraphs: [
        'Las grabaciones de un diario así no se envían a tu servidor de modelos: su dirección es solo para el modelo de chat. Al guardar una entrada con una grabación, tu navegador la convierte en texto por sí solo, con un modelo de reconocimiento de voz. Thoughty guarda solo el texto, como transcripción de la grabación.',
        'La primera vez, el modelo se descarga en tu navegador (decenas de megabytes) y la tarjeta de la grabación muestra el progreso; después se conserva. Si falla, la tarjeta dice por qué, con **Volver a intentarlo**.',
      ],
    },
  ],
  tips: [
    'Usa una dirección `https` con un certificado en el que confíe tu navegador para un servidor en otro lugar de tu red.',
    'En tus otros diarios, **Transcribir el audio** en una grabación envía esa grabación al proveedor de IA de Thoughty.',
  ],
  limits: [
    'La dirección, el modelo y la clave se quedan solo en este navegador, así que configura cada dispositivo por separado. La clave se olvida al cerrar sesión.',
    'Una dirección `http` simple solo funciona para un servidor en este dispositivo (`localhost` o `127.0.0.1`).',
    'El etiquetado al guardar solo funciona mientras Thoughty está abierto. Las funciones que leen todo tu diario y la prosa de IA de un libro dejan fuera el diario.',
    'Transcribir en el dispositivo necesita un navegador reciente con WebAssembly, Web Workers y Web Audio, y memoria suficiente.',
  ],
};

export default article;
