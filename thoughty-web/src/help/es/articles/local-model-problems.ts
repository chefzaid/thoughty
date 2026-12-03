import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'local-model-problems',
  category: 'troubleshooting',
  title: 'Tu propio modelo no se conecta',
  summary: 'Lo que significa cada mensaje de Probar la conexión, y cómo corregir la dirección, los ajustes del servidor o el modelo.',
  route: '/profile',
  related: ['own-model', 'diary-ai-choice', 'ai-not-available'],
  sections: [
    {
      heading: 'Probarlo primero',
      paragraphs: [
        'En **Perfil** › **Configuración de la IA**, en **Tu propio modelo**, pulsa **Probar la conexión**. Dice «Conectado:» y el nombre del modelo cuando todo va bien, y si no, qué falla.',
      ],
    },
    {
      heading: 'No se puede conectar con el servidor',
      paragraphs: [
        '«No se pudo conectar con tu servidor de modelos.» Comprueba que el servidor está en marcha en la **Dirección del servidor** que pusiste, que un servidor `https` tiene un certificado en el que confía este navegador y, si tu navegador pregunta si este sitio puede conectarse con aplicaciones de este dispositivo o de tu red, permítelo.',
        '«El http simple solo funciona con un servidor en este dispositivo (localhost o 127.0.0.1).» Un servidor en otro lugar necesita una dirección `https`, o un puerto redirigido a este dispositivo (un túnel SSH).',
        '«Ninguna API compatible con OpenAI respondió en esta dirección.» La dirección suele terminar en `/v1`, como `http://localhost:11434/v1` para Ollama.',
      ],
    },
    {
      heading: 'El servidor responde, pero rechaza',
      paragraphs: [
        '«Tu servidor de modelos respondió pero no permite este sitio.» Permite la dirección que muestra el panel: en Ollama, pon `OLLAMA_ORIGINS` con ella y reinicia Ollama; en LM Studio, activa CORS en los ajustes del servidor.',
        '«Tu servidor de modelos rechazó la clave de API.» Revisa la **Clave de API (opcional)**, o déjala vacía si tu servidor no necesita ninguna.',
        '«Tu servidor de modelos no tiene este modelo.» Revisa el nombre del **Modelo**, o descárgalo primero (en Ollama, `ollama pull` y su nombre). El panel muestra los modelos que tiene tu servidor.',
      ],
    },
    {
      heading: 'Se conecta, pero responde mal',
      paragraphs: [
        '«Tu modelo tardó demasiado en responder.» Vuelve a intentarlo, o usa un modelo más pequeño. «Tu modelo respondió, pero no en la forma pedida.» Vuelve a intentarlo, o usa un modelo más grande.',
      ],
    },
  ],
  limits: [
    'La dirección, el modelo y la clave se guardan solo en este navegador: configura cada dispositivo por separado. Un diario en **Solo mi propio modelo** dice «Este diario usa solo tu propio modelo. Configura primero su dirección en Perfil › Configuración de la IA.» en un dispositivo que no los tiene.',
    'Si este navegador no puede guardar datos para el sitio, al guardar dice «Este navegador no pudo guardar estos ajustes.»',
  ],
};

export default article;
