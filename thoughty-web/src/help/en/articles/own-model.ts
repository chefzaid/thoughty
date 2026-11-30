import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'own-model',
  category: 'ai',
  title: 'Use your own model, and transcribe on your device',
  summary: 'Send a diary’s AI to a model you run, such as Ollama, and turn its recordings into text without them leaving your device.',
  route: '/profile',
  related: ['diary-ai-choice', 'ai-key-and-models', 'attachments', 'dictation', 'local-model-problems'],
  sections: [
    {
      heading: 'Connect your model server',
      steps: [
        'Run an OpenAI-compatible server, such as Ollama, LM Studio or llama.cpp, and download a model on it.',
        'Allow Thoughty’s address on that server: for Ollama, set `OLLAMA_ORIGINS` to it; in LM Studio, turn on CORS.',
        'In **Profile** › **AI Configuration**, under **Your own model**, fill in the **Server address** (such as `http://localhost:11434/v1` for Ollama) and the **Model** name. Add an **API key (optional)** only if your server asks for one.',
        'Press **Test connection**, then **Save model server**.',
      ],
      screenshot: {
        id: 'local-model-panel',
        alt: 'The Your own model panel with the server address http://localhost:11434/v1, the model llama3.2:latest, an empty API key field, the Save model server and Test connection buttons, and the message Connected: llama3.2:latest is ready on your server.',
        caption: 'A model server on this computer, tested and ready.',
      },
      paragraphs: [
        'When something is wrong, **Test connection** says what: the server cannot be reached, does not allow this site (it shows the address to allow), refused the key, or does not have the model.',
      ],
    },
    {
      heading: 'Use it for a diary',
      paragraphs: [
        'In **Manage Diaries**, set the diary’s **AI** to **My own model only**. Its **Rephrase**, **Auto Tag** and tagging on save, **Summarize entry**, **Discuss with AI**, **Get Inspired**, bulk **Rephrase** and, for a memoir in it, the follow-up questions then go from your browser straight to your server, never through Thoughty. No confirmation is asked, since the server is yours.',
        'An entry’s chat is kept only in this browser, and deleted when you sign out.',
      ],
    },
    {
      heading: 'Recordings are transcribed on this device',
      paragraphs: [
        'Recordings in such a diary are not sent to your model server: its address is for the chat model only. When you save an entry with a recording, your browser turns it into text on its own, with a speech-recognition model. Thoughty keeps only the text, as the recording’s transcript.',
        'The first time, the model is downloaded to your browser (tens of megabytes) and the recording’s card shows the progress; after that it is kept. If it fails, the card says why, with **Try again**.',
      ],
    },
  ],
  tips: [
    'Use an `https` address with a certificate your browser trusts for a server elsewhere on your network.',
    'In your other diaries, **Transcribe audio** on a recording sends that recording to Thoughty’s AI provider instead.',
  ],
  limits: [
    'The address, model and key stay in this browser only, so set up each device on its own. The key is forgotten when you sign out.',
    'Plain `http` works only for a server on this device (`localhost` or `127.0.0.1`).',
    'Tagging on save runs only while Thoughty is open. The features that read your whole journal and a book’s AI prose leave the diary out.',
    'Transcribing on the device needs a recent browser with WebAssembly, Web Workers and Web Audio, and enough memory.',
  ],
};

export default article;
