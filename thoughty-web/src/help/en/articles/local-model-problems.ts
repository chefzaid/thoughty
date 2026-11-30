import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'local-model-problems',
  category: 'troubleshooting',
  title: 'Your own model does not connect',
  summary: 'What each message of Test connection means, and how to fix the address, the server’s settings or the model.',
  route: '/profile',
  related: ['own-model', 'diary-ai-choice', 'ai-not-available'],
  sections: [
    {
      heading: 'Test it first',
      paragraphs: [
        'In **Profile** › **AI Configuration**, under **Your own model**, press **Test connection**. It says “Connected:” and the model’s name when all is well, and otherwise what is wrong.',
      ],
    },
    {
      heading: 'The server cannot be reached',
      paragraphs: [
        '“Your model server could not be reached.” Check that the server is running at the **Server address** you set, that an `https` server has a certificate this browser trusts, and, if your browser asks whether this site may reach apps on this device or your network, allow it.',
        '“Plain http only works for a server on this device (localhost or 127.0.0.1).” A server elsewhere needs an `https` address, or a port forwarded to this device (an SSH tunnel).',
        '“No OpenAI-compatible API answered at this address.” The address usually ends in `/v1`, such as `http://localhost:11434/v1` for Ollama.',
      ],
    },
    {
      heading: 'The server answers, but refuses',
      paragraphs: [
        '“Your model server answered but does not allow this site.” Allow the address the panel shows: for Ollama, set `OLLAMA_ORIGINS` to it and restart Ollama; in LM Studio, turn on CORS in the server settings.',
        '“Your model server refused the API key.” Check the **API key (optional)**, or leave it empty if your server needs none.',
        '“Your model server does not have this model.” Check the **Model** name, or download it first (for Ollama, `ollama pull` and its name). The panel lists the models your server has.',
      ],
    },
    {
      heading: 'It connects, but answers badly',
      paragraphs: [
        '“Your model took too long to answer.” Try again, or use a smaller model. “Your model answered, but not in the form asked for.” Try again, or use a larger model.',
      ],
    },
  ],
  limits: [
    'The address, model and key are kept in this browser only: set up each device on its own. A diary set to **My own model only** says “This diary uses only your own model. Set up its address in Profile › AI Configuration first.” on a device without them.',
    'If this browser cannot store data for the site, saving says “This browser could not keep these settings.”',
  ],
};

export default article;
